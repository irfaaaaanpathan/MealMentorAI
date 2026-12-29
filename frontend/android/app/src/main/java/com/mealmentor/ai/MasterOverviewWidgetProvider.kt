package com.mealmentor.ai

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class MasterOverviewWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val prefs = context.getSharedPreferences("mealmentor_widget_prefs", Context.MODE_PRIVATE)
        val calories = prefs.getInt("calories", 0)
        val targetCalories = prefs.getInt("target_calories", 2100)
        val steps = prefs.getInt("steps", 0)
        val targetSteps = prefs.getInt("target_steps", 8000)
        val water = prefs.getInt("water", 0)
        val targetWater = prefs.getInt("target_water", 8)
        val sleep = prefs.getFloat("sleep", 0f)
        val targetSleep = prefs.getFloat("target_sleep", 8.0f)

        for (appWidgetId in appWidgetIds) {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val views = RemoteViews(context.packageName, R.layout.widget_master_overview).apply {
                setOnClickPendingIntent(R.id.widget_master_root, pendingIntent)
                setTextViewText(R.id.widget_calories_text, String.format("%,d kcal", calories))
                setTextViewText(R.id.widget_calories_target, String.format("Target: %,d", targetCalories))
                setTextViewText(R.id.widget_steps_text, String.format("%,d steps", steps))
                setTextViewText(R.id.widget_steps_target, String.format("Target: %,d", targetSteps))
                setTextViewText(R.id.widget_water_text, "$water glasses")
                setTextViewText(R.id.widget_water_target, "Target: $targetWater glasses")
                setTextViewText(R.id.widget_sleep_text, String.format("%.1f hrs", sleep))
                setTextViewText(R.id.widget_sleep_target, String.format("Target: %.1f hrs", targetSleep))
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
