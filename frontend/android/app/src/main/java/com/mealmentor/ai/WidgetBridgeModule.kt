package com.mealmentor.ai

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class WidgetBridgeModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName(): String = "WidgetBridge"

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

        val appWidgetManager = AppWidgetManager.getInstance(context)

        // 1. Update Master Overview Widget
        val masterIds = appWidgetManager.getAppWidgetIds(ComponentName(context, MasterOverviewWidgetProvider::class.java))
        if (masterIds != null && masterIds.isNotEmpty()) {
            val intent = Intent(context, MasterOverviewWidgetProvider::class.java).apply {
                action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, masterIds)
            }
            context.sendBroadcast(intent)
        }

        // 2. Update Quick Trackers Widget
        val quickIds = appWidgetManager.getAppWidgetIds(ComponentName(context, QuickTrackersWidgetProvider::class.java))
        if (quickIds != null && quickIds.isNotEmpty()) {
            val intent = Intent(context, QuickTrackersWidgetProvider::class.java).apply {
                action = AppWidgetManager.ACTION_APPWIDGET_UPDATE
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, quickIds)
            }
            context.sendBroadcast(intent)
        }
    }
}

