package com.example.urbanease.screens.splash

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.urbanease.navigation.RoleRouting
import com.example.urbanease.network.ApiErrorCodes
import com.example.urbanease.network.toApiException
import com.example.urbanease.network.userMessage
import com.example.urbanease.repository.AuthRepository
import com.example.urbanease.repository.SessionRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SplashViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val sessionRepository: SessionRepository
) : ViewModel() {

    /**
     * Restores a persisted Firebase session through `POST /auth/session`, which returns the
     * authoritative role and enforces suspension. Calls back with the role, or null for Login
     * (with a message queued for the Login screen when something went wrong).
     */
    fun resolveRole(onResult: (String?) -> Unit) {
        if (authRepository.currentUser == null) {
            onResult(null)
            return
        }
        viewModelScope.launch {
            sessionRepository.establishSession().fold(
                onSuccess = { user ->
                    if (RoleRouting.isKnownRole(user.role)) {
                        onResult(user.role)
                    } else {
                        authRepository.logout()
                        onResult(null)
                    }
                },
                onFailure = { error ->
                    val e = error.toApiException()
                    // Keep the Firebase session on transient failures so a retry can succeed;
                    // sign out when the backend rejected the account or the token.
                    if (e.code != ApiErrorCodes.NETWORK_ERROR && e.httpStatus < 500) {
                        authRepository.logout()
                    }
                    sessionRepository.setLoginMessage(error.userMessage("Couldn't restore your session. Please sign in."))
                    onResult(null)
                }
            )
        }
    }
}
