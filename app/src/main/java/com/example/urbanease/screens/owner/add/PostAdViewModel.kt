package com.example.urbanease.screens.owner.add

import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.Property
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.ImageTooLargeException
import com.example.urbanease.repository.ImageUploadRepository
import com.example.urbanease.repository.PropertyRepository
import com.example.urbanease.screens.owner.add.form.PropertyField
import com.example.urbanease.screens.owner.add.form.PropertyFormState
import com.example.urbanease.screens.owner.add.form.toPropertyFormState
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import java.util.UUID
import javax.inject.Inject

@HiltViewModel
class PostAdViewModel @Inject constructor(
    private val propertyRepository: PropertyRepository,
    private val imageUploadRepository: ImageUploadRepository,
    private val authRepository: AuthRepository
) : ViewModel() {
    
    var uiState by mutableStateOf(PostAdUiState())
        private set

    var formState by mutableStateOf(PropertyFormState())
        private set

    var editingProperty by mutableStateOf<Property?>(null)
        private set

    fun updateField(field: PropertyField, value: String) {
        formState = formState.updated(field, value)
    }

    fun validateForm(requireLocation: Boolean = true): Boolean {
        return formState.isValid(requireLocation)
    }

    fun mapFormToAd() {
        uiState = uiState.copy(
            ad = formState.toProperty(uiState.ad)
        )
    }

    fun loadPropertyIntoForm(property: Property) {
        editingProperty = property
        formState = property.toPropertyFormState()
    }

    fun createUpdatedProperty(original: Property): Property {
        return formState.toProperty(original)
    }

    fun loadPropertyForEdit(propertyId: String) {
        uiState = uiState.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            propertyRepository.getPropertyDetail(propertyId)
                .onSuccess { detail -> loadPropertyIntoForm(detail.property) }
                .onFailure { e ->
                    uiState = uiState.copy(errorMessage = e.userMessage("Couldn't load this property"))
                }
            uiState = uiState.copy(isLoading = false)
        }
    }

    /**
     * `PUT /properties/{id}`. The backend decides whether the edit is resubmitted for
     * verification; [onSuccess] receives the stored property and that flag.
     */
    fun updateEditedProperty(
        onSuccess: (Property, Boolean) -> Unit,
        onFailure: (String) -> Unit
    ) {
        val original = editingProperty ?: return
        if (!validateForm(requireLocation = true)) {
            uiState = uiState.copy(errorMessage = "Please fill in all fields")
            return
        }
        if (uiState.isLoading) return

        uiState = uiState.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            propertyRepository.updateProperty(original.propertyId, createUpdatedProperty(original))
                .onSuccess { result ->
                    editingProperty = result.property
                    formState = result.property.toPropertyFormState()
                    uiState = uiState.copy(isLoading = false)
                    onSuccess(result.property, result.resubmitted)
                }
                .onFailure { e ->
                    val message = e.userMessage("Unable to update property")
                    uiState = uiState.copy(isLoading = false, errorMessage = message)
                    onFailure(message)
                }
        }
    }

    fun addImage(uri: Uri) {
        val currentImages = uiState.selectedImages.toMutableList()
        currentImages.add(uri)
        onImagesChanged(currentImages)
    }

    fun removeImage(uri: Uri) {
        val currentImages = uiState.selectedImages.toMutableList()
        currentImages.remove(uri)
        onImagesChanged(currentImages)
    }

    private fun onImagesChanged(images: List<Uri>) {
        uiState = uiState.copy(selectedImages = images)
        // Uploaded paths are index-based under the draft's propertyId and Storage is create-only,
        // so a different selection starts over with a fresh propertyId.
        resetDraftUpload()
    }

    private fun resetDraftUpload() {
        draftPropertyId = null
        uploadedImageUrls.clear()
    }

    // Stable across retries of one submission: it is the Storage folder and the Idempotency-Key.
    private var draftPropertyId: String? = null
    private val uploadedImageUrls = mutableMapOf<Int, String>()

    /**
     * Uploads the photos (in selection order) to `properties/{uid}/{propertyId}/{index}.jpg`,
     * then creates the listing with `POST /properties` and `Idempotency-Key: <propertyId>`.
     * A retry after a failure reuses the propertyId and the photos already uploaded.
     */
    fun postAdToFirestore(
        onSuccess: () -> Unit,
        onFailure: (Exception) -> Unit
    ) {
        if (authRepository.currentUserId == null) {
            uiState = uiState.copy(errorMessage = "User not authenticated")
            return
        }
        if (uiState.isLoading) return

        val propertyId = draftPropertyId ?: UUID.randomUUID().toString().also { draftPropertyId = it }
        val images = uiState.selectedImages

        uiState = uiState.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            val imageUrls = try {
                imageUploadRepository.uploadPropertyImages(propertyId, images, uploadedImageUrls)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                val message = if (e is ImageTooLargeException) {
                    e.message ?: "Photo is too large"
                } else {
                    "Couldn't upload photos. Check your connection and try again."
                }
                uiState = uiState.copy(isLoading = false, errorMessage = message)
                onFailure(e)
                return@launch
            }

            propertyRepository.createProperty(propertyId, uiState.ad.copy(imageUrls = imageUrls))
                .onSuccess {
                    resetDraftUpload()
                    uiState = uiState.copy(isLoading = false)
                    onSuccess()
                }
                .onFailure { e ->
                    uiState = uiState.copy(
                        isLoading = false,
                        errorMessage = e.userMessage("Couldn't publish your listing. Please try again.")
                    )
                    onFailure(e as? Exception ?: Exception(e))
                }
        }
    }
}
