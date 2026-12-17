package com.example.urbanease.screens.login

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.model.MUser
import com.example.urbanease.navigation.RoleRouting
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.SessionRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class LoginScreenViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val sessionRepository: SessionRepository
) : ViewModel() {
    
    var uiState by mutableStateOf(LoginUiState())
        private set

    init {
        // e.g. "account suspended" or "can't reach the server" from the Splash session check
        sessionRepository.consumeLoginMessage()?.let { uiState = uiState.copy(error = it) }
    }


    fun validateEmail(email: String) {
        val cleanEmail = email.trim()

        val emailError = when {
            cleanEmail.isBlank() -> "Email cannot be empty"
            cleanEmail.any { it.isWhitespace() } -> "Email should not contain spaces"
            !android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches() -> {
                if (cleanEmail.contains(".com")) "Invalid email format" else null
            }
            else -> null
        }
        uiState = uiState.copy(emailError = emailError)
    }

    fun validatePassword(password: String) {
        val passwordError = when {
            password.isBlank() -> "Password cannot be empty"
            password.length < 6 -> "Password must be at least 6 characters"
            else -> null
        }
        uiState = uiState.copy(passwordError = passwordError)
    }


    fun onEmailChange(newEmail: String) {
        uiState = uiState.copy(email = newEmail)
        validateEmail(newEmail)
    }

    fun onPasswordChange(newPassword: String) {
        uiState = uiState.copy(password = newPassword)
        validatePassword(newPassword)
    }
    /**
     * Creates the Firebase account, then the backend profile via `POST /auth/session`
     * (which resolves the role; admin can never be requested). Calls [home] with the
     * role returned by the backend.
     */
    fun createUserWithEmailAndPassword(
        email: String,
        password: String,
        role: String,
        displayName: String,
        phoneNumber: String,
        home: (String) -> Unit
    ) {

        val cleanEmail = email.trim()
        val cleanPassword = password.trim()

        if (cleanEmail.isBlank() || cleanPassword.isBlank()) {
            uiState = uiState.copy(error = "Email and Password cannot be empty")
            return
        }
        if (cleanEmail.any { it.isWhitespace() }) {
            uiState = uiState.copy(error = "Email should not contain spaces")
            return
        }

        if (!android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches()) {
            uiState = uiState.copy(error = "Invalid email format")
            return
        }

        val requestedRole = role.lowercase().takeIf {
            it == RoleRouting.ROLE_OWNER || it == RoleRouting.ROLE_BACHELOR
        } ?: RoleRouting.ROLE_BACHELOR

        if (uiState.isLoading) return

        startLoading()

        viewModelScope.launch {
            authRepository.signup(cleanEmail, cleanPassword)
                .onSuccess {
                    startSession(home) {
                        sessionRepository.establishSession(
                            requestedRole = requestedRole,
                            displayName = displayName,
                            phoneNumber = phoneNumber
                        )
                    }
                }
                .onFailure { exception ->
                    finishLoading()
                    uiState = uiState.copy(error = exception.message ?: "Signup failed")
                }
        }
    }


    fun signInWithEmailAndPassword(email: String, password: String, home: (String) -> Unit) {

        val cleanEmail = email.trim()
        val cleanPassword = password.trim()

        if (cleanEmail.isBlank() || cleanPassword.isBlank()) {
            uiState = uiState.copy(error = "Email and Password cannot be empty")
            return
        }

        if (cleanEmail.any { it.isWhitespace() }) {
            uiState = uiState.copy(error = "Email should not contain spaces")
            return
        }

        if (!android.util.Patterns.EMAIL_ADDRESS.matcher(cleanEmail).matches()) {
            uiState = uiState.copy(error = "Invalid email format")
            return
        }

        if (uiState.isLoading) return

        startLoading()

        viewModelScope.launch {
            authRepository.login(cleanEmail, cleanPassword)
                .onSuccess {
                    startSession(home) { sessionRepository.establishSession() }
                }
                .onFailure { exception ->
                    finishLoading()
                    uiState = uiState.copy(error = exception.message ?: "Login failed")
                }
        }
    }

    /**
     * Runs the backend session call and routes by the role it returns. Suspended accounts and
     * unknown roles are signed out of Firebase so the app never holds a half-valid session.
     */
    private suspend fun startSession(
        home: (String) -> Unit,
        establish: suspend () -> Result<MUser>
    ) {
        establish()
            .onSuccess { user ->
                finishLoading()
                if (RoleRouting.isKnownRole(user.role)) {
                    home(user.role)
                } else {
                    authRepository.logout()
                    uiState = uiState.copy(error = "Your account role is not recognised. Please contact support.")
                }
            }
            .onFailure { error ->
                finishLoading()
                authRepository.logout()
                uiState = uiState.copy(error = error.userMessage("Couldn't sign you in. Please try again."))
            }
    }

    private fun startLoading() {
        uiState = uiState.copy(isLoading = true, error = null)
    }

    private fun finishLoading() {
        uiState = uiState.copy(isLoading = false)
    }
}
