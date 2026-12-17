package com.example.urbanease.repository

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.tasks.await
import javax.inject.Inject
import javax.inject.Singleton

/** Firebase Authentication only (identity). Profiles, roles and suspension live in the backend. */
@Singleton
class AuthRepository @Inject constructor(
    private val auth: FirebaseAuth
) {
    val currentUserId: String?
        get() = auth.currentUser?.uid

    val currentUser: FirebaseUser?
        get() = auth.currentUser

    suspend fun login(email: String, password: String): Result<String> = authCall {
        auth.signInWithEmailAndPassword(email, password).await().user?.uid
    }

    suspend fun signup(email: String, password: String): Result<String> = authCall {
        auth.createUserWithEmailAndPassword(email, password).await().user?.uid
    }

    /** Forces a new ID token, e.g. after the backend changed the user's custom claims. */
    suspend fun refreshIdToken() {
        try {
            auth.currentUser?.getIdToken(true)?.await()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            // Non-fatal: the OkHttp authenticator refreshes on the next 401 anyway.
        }
    }

    fun logout() {
        auth.signOut()
    }

    private suspend fun authCall(block: suspend () -> String?): Result<String> {
        return try {
            val uid = block() ?: auth.currentUser?.uid
            if (uid != null) {
                Result.success(uid)
            } else {
                Result.failure(IllegalStateException("Unable to determine current user"))
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
}
