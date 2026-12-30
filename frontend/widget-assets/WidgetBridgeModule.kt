package com.mealmentor.ai

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject

class WidgetBridgeModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName(): String = "WidgetBridge"

    @ReactMethod
    fun updateWidgetJson(jsonStr: String) {
        try {
            val context = reactApplicationContext
            val json = JSONObject(jsonStr)
            val prefs = context.getSharedPreferences("mealmentor_widget_prefs", Context.MODE_PRIVATE)
            prefs.edit().apply {
                putString("widget_payload_json", jsonStr)
                putInt("calories", json.optInt("calories", 0))
                putInt("target_calories", json.optInt("targetCalories", 2100))
                putInt("protein", json.optInt("protein", 0))
                putInt("target_protein", json.optInt("targetProtein", 125))
                putInt("carbs", json.optInt("carbs", 0))
                putInt("target_carbs", json.optInt("targetCarbs", 220))
                putInt("fat", json.optInt("fat", 0))
                putInt("target_fat", json.optInt("targetFat", 55))
                putInt("steps", json.optInt("steps", 0))
                putInt("target_steps", json.optInt("targetSteps", 8000))
                putInt("water", json.optInt("water", 0))
                putInt("target_water", json.optInt("targetWater", 8))
                putFloat("sleep", json.optDouble("sleep", 0.0).toFloat())
                putFloat("target_sleep", json.optDouble("targetSleep", 8.0).toFloat())
                putInt("workout", json.optInt("workout", 0))
                putInt("target_workout", json.optInt("targetWorkout", 45))
                putInt("medicine_taken", json.optInt("medicineTaken", 0))
                putInt("medicine_total", json.optInt("medicineTotal", 0))
                putFloat("weight", json.optDouble("weight", 70.0).toFloat())
                putFloat("target_weight", json.optDouble("targetWeight", 68.0).toFloat())
                putString("theme_mode", json.optString("themeMode", "light"))
                putInt("glass_transparency", json.optInt("glassTransparency", 55))
                val arr = json.optJSONArray("enabledTrackers")
                if (arr != null) {
                    val list = mutableListOf<String>()
                    for (i in 0 until arr.length()) {
                        list.add(arr.optString(i))
                    }
                    putString("enabled_trackers", list.joinToString(","))
                }
                apply()
            }
            broadcastWidgetUpdates(context)
        } catch (_: Exception) {
            // Never allow widget sync issues to crash the main React Native activity
        }
    }

    @ReactMethod
    fun updateWidgetData(
        calories: Int,
        targetCalories: Int,
        steps: Int,
        targetSteps: Int,
        water: Int,
        targetWater: Int,
        sleep: Double,
        targetSleep: Double,
        workout: Int
    ) {
        try {
            val context = reactApplicationContext
            val prefs = context.getSharedPreferences("mealmentor_widget_prefs", Context.MODE_PRIVATE)
            prefs.edit().apply {
                putInt("calories", calories)
                putInt("target_calories", targetCalories)
                putInt("steps", steps)
                putInt("target_steps", targetSteps)
                putInt("water", water)
                putInt("target_water", targetWater)
                putFloat("sleep", sleep.toFloat())
                putFloat("target_sleep", targetSleep.toFloat())
                putInt("workout", workout)
                apply()
            }
            broadcastWidgetUpdates(context)
        } catch (_: Exception) {
            // Never allow widget sync issues to crash the main React Native activity
        }
    }

    private fun broadcastWidgetUpdates(context: Context) {
        val appWidgetManager = AppWidgetManager.getInstance(context)
        val providers = listOf(
            MasterOverviewWidgetProvider::class.java,
            DailyMacroRingsWidgetProvider::class.java,
            ScanFoodWidgetProvider::class.java
        )
        for (provider in providers) {
            val ids = appWidgetManager.getAppWidgetIds(ComponentName(context, provider))
            if (ids != null && ids.isNotEmpty()) {
                val intent = Intent(context, provider).apply {
                    action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
                }
                context.sendBroadcast(intent)
            }
        }
    }
}
