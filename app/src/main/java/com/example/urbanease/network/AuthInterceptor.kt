package com.example.urbanease.network

import com.google.android.gms.tasks.Tasks
import com.google.firebase.auth.FirebaseAuth
import okhttp3.Authenticator
import okhttp3.Interceptor
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route
import java.io.IOException
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

private const val AUTHORIZATION = "Authorization"
private const val TOKEN_TIMEOUT_SECONDS = 15L

/**
 * Blocks on the Firebase ID token. OkHttp runs interceptors/authenticators on its own
 * worker threads, never the main thread, so [Tasks.await] is safe here.
 * Any failure is rethrown as IOException: OkHttp only routes IOExceptions back to the
 * caller (anything else crashes its dispatcher thread), and the app maps them to NETWORK_ERROR.
 */
private fun FirebaseAuth.fetchIdToken(forceRefresh: Boolean): String? {
    val user = currentUser ?: return null
    return try {
        Tasks.await(user.getIdToken(forceRefresh), TOKEN_TIMEOUT_SECONDS, TimeUnit.SECONDS).token
    } catch (e: Exception) {
        throw IOException("Unable to obtain Firebase ID token", e)
    }
}

/** Adds `Authorization: Bearer <Firebase ID token>` to every request when a user is signed in. */
@Singleton
class AuthInterceptor @Inject constructor(
    private val auth: FirebaseAuth
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val request = chain.request()
        val token = auth.fetchIdToken(forceRefresh = false)
            ?: return chain.proceed(request)
        return chain.proceed(
            request.newBuilder()
                .header(AUTHORIZATION, "Bearer $token")
                .build()
        )
    }
}

/**
 * On a 401, retries the request exactly once with a force-refreshed ID token
 * (e.g. after custom claims changed or the cached token expired). A 401 means the
 * server did not process the request, so the single retry is safe even for POSTs.
 */
@Singleton
class TokenAuthenticator @Inject constructor(
    private val auth: FirebaseAuth
) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? {
        // Only one refresh attempt per call chain.
        if (response.priorResponse != null) return null
        val token: String? = try {
            auth.fetchIdToken(forceRefresh = true)
        } catch (e: IOException) {
            null
        }
        if (token == null) return null
        return response.request.newBuilder()
            .header(AUTHORIZATION, "Bearer $token")
            .build()
    }
}
