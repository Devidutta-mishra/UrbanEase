package com.example.urbanease.screens.owner.details

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.PropertyRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Owner view of one listing. Every command returns the property as the server stored it,
 * which replaces the local copy (no client-side re-implementation of the state machine).
 */
@HiltViewModel
class PropertyDetailViewModel @Inject constructor(
    private val repository: PropertyRepository
) : ViewModel() {

    var uiState by mutableStateOf(PropertyDetailUiState())
        private set

    fun loadProperty(propertyId: String) {
        uiState = uiState.copy(isLoading = true, error = null)
        viewModelScope.launch {
            repository.getPropertyDetail(propertyId)
                .onSuccess { detail ->
                    uiState = uiState.copy(property = detail.property, isLoading = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        error = e.userMessage("Couldn't load this property")
                    )
                }
        }
    }

    /** `PATCH /properties/{id}/availability` (available/rented/sold; approved listings only). */
    fun updatePropertyStatus(propertyStatus: String) {
        val property = uiState.property ?: return
        if (uiState.isUpdatingStatus) return
        uiState = uiState.copy(isUpdatingStatus = true, error = null)
        viewModelScope.launch {
            repository.updateAvailability(property.propertyId, propertyStatus)
                .onSuccess { updated ->
                    uiState = uiState.copy(property = updated, isUpdatingStatus = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isUpdatingStatus = false,
                        error = e.userMessage("Unable to update property status")
                    )
                }
        }
    }

    /** `DELETE /properties/{id}`; the backend also removes enquiries, favorites, reviews and photos. */
    fun deleteProperty(onDeleted: () -> Unit) {
        val property = uiState.property ?: return
        if (uiState.isDeleting) return
        uiState = uiState.copy(isDeleting = true, error = null)
        viewModelScope.launch {
            repository.deleteProperty(property.propertyId)
                .onSuccess {
                    uiState = uiState.copy(isDeleting = false)
                    onDeleted()
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isDeleting = false,
                        error = e.userMessage("Unable to delete this listing")
                    )
                }
        }
    }

    /** `POST /properties/{id}/submit` (from draft, changes_requested or rejected). */
    fun submitForReview() {
        val property = uiState.property ?: return
        if (uiState.isUpdatingStatus) return
        uiState = uiState.copy(isUpdatingStatus = true, error = null)
        viewModelScope.launch {
            repository.submitProperty(property.propertyId)
                .onSuccess { updated ->
                    uiState = uiState.copy(property = updated, isUpdatingStatus = false)
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isUpdatingStatus = false,
                        error = e.userMessage("Unable to submit for verification")
                    )
                }
        }
    }
}
