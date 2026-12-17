package com.example.urbanease.network

import com.google.gson.Gson
import com.google.gson.TypeAdapter
import com.google.gson.TypeAdapterFactory
import com.google.gson.reflect.TypeToken
import com.google.gson.stream.JsonReader
import com.google.gson.stream.JsonWriter
import java.lang.reflect.Modifier

/**
 * The shared domain models (Property, BookingRequest, ...) declare non-null Kotlin fields
 * with defaults. Gson writes an explicit JSON `null` straight into such a field, which would
 * later crash with an NPE in the UI. For the listed classes this factory replaces any field
 * left null after deserialisation with the value from a default-constructed instance
 * (every listed class has defaults for all constructor params, hence a no-arg constructor).
 */
class NullSafeModelAdapterFactory(
    private val classes: Set<Class<*>>
) : TypeAdapterFactory {

    override fun <T> create(gson: Gson, type: TypeToken<T>): TypeAdapter<T>? {
        val rawType = type.rawType
        if (rawType !in classes) return null
        val delegate = gson.getDelegateAdapter(this, type)
        val fields = rawType.declaredFields
            .filter { !Modifier.isStatic(it.modifiers) && !it.type.isPrimitive }
            .onEach { it.isAccessible = true }

        return object : TypeAdapter<T>() {
            override fun write(out: JsonWriter, value: T?) {
                delegate.write(out, value)
            }

            override fun read(reader: JsonReader): T? {
                val value = delegate.read(reader) ?: return null
                var defaults: Any? = null
                for (field in fields) {
                    if (field.get(value) == null) {
                        if (defaults == null) {
                            defaults = rawType.getDeclaredConstructor().newInstance()
                        }
                        field.set(value, field.get(defaults))
                    }
                }
                return value
            }
        }
    }
}
