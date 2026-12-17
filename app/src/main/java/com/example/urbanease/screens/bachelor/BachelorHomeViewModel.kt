package com.example.urbanease.screens.bachelor

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.Property
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.PropertyRepository
import com.example.urbanease.repository.UserRepository
import com.google.firebase.firestore.ListenerRegistration
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class BachelorHomeViewModel @Inject constructor(
    private val repository: PropertyRepository,
    private val userRepository: UserRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    var uiState by mutableStateOf(BachelorHomeUiState())
        private set

    private var favoritesListener: ListenerRegistration? = null
    private var feedJob: Job? = null
    private var loadMoreJob: Job? = null
    private var savedJob: Job? = null
    private var lastSavedIds: Set<String>? = null

    /** Saved tab: favorites (live ids) resolved through the API; unfavorited items drop out at once. */
    val favoriteProperties: List<Property>
        get() = uiState.savedProperties.filter { it.propertyId in uiState.favoriteIds }

    /** The feed is filtered server-side; kept as a property so the screen code is unchanged. */
    val filteredProperties: List<Property>
        get() = uiState.properties

    init {
        loadUserProfile()
        loadFavorites()
    }

    private fun loadUserProfile() {
        viewModelScope.launch {
            userRepository.getMe().onSuccess { profile ->
                uiState = uiState.copy(userProfile = profile)
            }
        }
    }

    private fun loadFavorites() {
        val currentUserId = authRepository.currentUserId ?: return
        favoritesListener?.remove()
        favoritesListener = repository.listenToFavoriteIds(currentUserId) { ids ->
            uiState = uiState.copy(favoriteIds = ids)
            loadSavedProperties(ids)
        }
    }

    private fun loadSavedProperties(ids: Set<String>, force: Boolean = false) {
        // Removals are handled by the favoriteProperties filter; only fetch when ids were added.
        val previous = lastSavedIds
        if (!force && previous != null && previous.containsAll(ids)) return
        savedJob?.cancel()
        savedJob = viewModelScope.launch {
            delay(SEARCH_DEBOUNCE_MS)
            uiState = uiState.copy(isSavedLoading = true, savedError = null)
            repository.getPropertiesByIds(ids)
                .onSuccess { properties ->
                    lastSavedIds = ids
                    uiState = uiState.copy(savedProperties = properties, isSavedLoading = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isSavedLoading = false,
                        savedError = e.userMessage("Couldn't load saved properties")
                    )
                }
        }
    }

    fun refreshSaved() {
        loadSavedProperties(uiState.favoriteIds, force = true)
    }

    fun toggleFavorite(propertyId: String) {
        val currentUserId = authRepository.currentUserId ?: return
        val shouldFavorite = propertyId !in uiState.favoriteIds
        // Optimistic update; the listener will reconcile with Firestore.
        uiState = uiState.copy(
            favoriteIds = if (shouldFavorite) uiState.favoriteIds + propertyId
            else uiState.favoriteIds - propertyId
        )
        viewModelScope.launch {
            try {
                repository.setFavorite(currentUserId, propertyId, shouldFavorite)
            } catch (e: Exception) {
                // Revert on failure
                uiState = uiState.copy(
                    favoriteIds = if (shouldFavorite) uiState.favoriteIds - propertyId
                    else uiState.favoriteIds + propertyId
                )
            }
        }
    }

    fun logout() {
        authRepository.logout()
    }

    fun onSearchQueryChanged(query: String) {
        uiState = uiState.copy(searchQuery = query)
        reloadFeed(debounce = true)
    }

    fun updateFilters(newFilters: PropertyFilters) {
        uiState = uiState.copy(filters = newFilters)
        reloadFeed(debounce = true)
    }

    fun clearFilters() {
        uiState = uiState.copy(filters = PropertyFilters())
        reloadFeed(debounce = true)
    }

    /** Loads the first page of the feed for the current search/filters. */
    fun loadAllProperties() {
        reloadFeed(debounce = false)
    }

    private fun reloadFeed(debounce: Boolean) {
        feedJob?.cancel()
        loadMoreJob?.cancel()
        feedJob = viewModelScope.launch {
            if (debounce) delay(SEARCH_DEBOUNCE_MS)
            uiState = uiState.copy(isLoading = true, isLoadingMore = false, error = null)
            val query = uiState.filters.toFeedQuery(uiState.searchQuery)
            repository.getFeed(query)
                .onSuccess { page ->
                    uiState = uiState.copy(
                        properties = page.items,
                        nextCursor = page.nextCursor,
                        isLoading = false
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        properties = emptyList(),
                        nextCursor = null,
                        isLoading = false,
                        error = e.userMessage("Couldn't load properties")
                    )
                }
        }
    }

    /** Appends the next page; called when the list is scrolled to its end. */
    fun loadMore() {
        val cursor = uiState.nextCursor ?: return
        if (uiState.isLoading || uiState.isLoadingMore || feedJob?.isActive == true) return
        val query = uiState.filters.toFeedQuery(uiState.searchQuery)
        uiState = uiState.copy(isLoadingMore = true, error = null)
        loadMoreJob = viewModelScope.launch {
            repository.getFeed(query, cursor = cursor)
                .onSuccess { page ->
                    val known = uiState.properties.mapTo(HashSet()) { it.propertyId }
                    uiState = uiState.copy(
                        properties = uiState.properties + page.items.filter { it.propertyId !in known },
                        nextCursor = page.nextCursor,
                        isLoadingMore = false
                    )
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoadingMore = false,
                        error = e.userMessage("Couldn't load more properties")
                    )
                }
        }
    }

    override fun onCleared() {
        super.onCleared()
        favoritesListener?.remove()
    }

    private companion object {
        const val SEARCH_DEBOUNCE_MS = 300L
    }
}
