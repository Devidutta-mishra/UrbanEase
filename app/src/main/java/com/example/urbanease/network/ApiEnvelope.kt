package com.example.urbanease.network

/**
 * Every backend response is wrapped in this envelope (see backend docs/API.md, "Envelope").
 * Exactly one of [data] / [error] is non-null.
 */
data class ApiEnvelope<T>(
    val data: T?,
    val error: ApiErrorBody?,
    val meta: ApiMeta?
)

data class ApiErrorBody(
    val code: String?,
    val message: String?,
    val details: List<ApiErrorDetail>?
)

data class ApiErrorDetail(
    val path: String?,
    val message: String?
)

data class ApiMeta(
    val requestId: String?
)

/** Generic list page: `{ items, nextCursor }`. */
data class PageDto<T>(
    val items: List<T>?,
    val nextCursor: String?
)

/** Domain-side page with non-null items. */
data class Page<T>(
    val items: List<T>,
    val nextCursor: String?
)

fun <T> PageDto<T>.toPage(): Page<T> = Page(items.orEmpty(), nextCursor?.takeIf { it.isNotBlank() })
