package com.example.urbanease.di

import com.example.urbanease.BuildConfig
import com.example.urbanease.model.BookingRequest
import com.example.urbanease.model.Property
import com.example.urbanease.model.PropertyReview
import com.example.urbanease.model.ReviewEntry
import com.example.urbanease.network.AuthInterceptor
import com.example.urbanease.network.NullSafeModelAdapterFactory
import com.example.urbanease.network.TokenAuthenticator
import com.example.urbanease.network.UrbanEaseApi
import com.google.gson.Gson
import com.google.gson.GsonBuilder
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object NetworkModule {

    @Provides
    @Singleton
    fun provideGson(): Gson = GsonBuilder()
        .registerTypeAdapterFactory(
            NullSafeModelAdapterFactory(
                setOf(
                    Property::class.java,
                    ReviewEntry::class.java,
                    BookingRequest::class.java,
                    PropertyReview::class.java
                )
            )
        )
        .create()

    @Provides
    @Singleton
    fun provideOkHttpClient(
        authInterceptor: AuthInterceptor,
        tokenAuthenticator: TokenAuthenticator
    ): OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        // No silent replays of non-idempotent requests; the only automatic retry is the
        // single token refresh done by TokenAuthenticator on a 401.
        .retryOnConnectionFailure(false)
        .addInterceptor(authInterceptor)
        .authenticator(tokenAuthenticator)
        .build()

    @Provides
    @Singleton
    fun provideRetrofit(client: OkHttpClient, gson: Gson): Retrofit = Retrofit.Builder()
        .baseUrl(BuildConfig.API_BASE_URL)
        .client(client)
        .addConverterFactory(GsonConverterFactory.create(gson))
        .build()

    @Provides
    @Singleton
    fun provideUrbanEaseApi(retrofit: Retrofit): UrbanEaseApi =
        retrofit.create(UrbanEaseApi::class.java)
}
