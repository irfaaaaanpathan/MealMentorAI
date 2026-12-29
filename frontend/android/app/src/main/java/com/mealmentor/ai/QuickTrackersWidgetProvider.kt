package com.mealmentor.ai

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class QuickTrackersWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val prefs = context.getSharedPreferences("mealmentor_widget_prefs", Context.MODE_PRIVATE)
        val calories = prefs.getInt("calories", 0)
        val steps = prefs.getInt("steps", 0)
        val water = prefs.getInt("water", 0)
        val sleep = prefs.getFloat("sleep", 0f)
        val workout = prefs.getInt("workout", 0)

        for (appWidgetId in appWidgetIds) {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                1,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val views = RemoteViews(context.packageName, R.layout.widget_quick_trackers).apply {
                setOnClickPendingIntent(R.id.widget_quick_root, pendingIntent)
                setTextViewText(R.id.widget_quick_calories, String.format("%,d kcal", calories))
                setTextViewText(R.id.widget_quick_steps, String.format("%,d steps", steps))
                setTextViewText(R.id.widget_quick_water, "$water glasses")
                setTextViewText(R.id.widget_quick_sleep, String.format("%.1f hrs", sleep))
                setTextViewText(R.id.widget_quick_workout, "$workout mins")
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
