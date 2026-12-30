package com.mealmentor.ai

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews

class MasterOverviewWidgetProvider : AppWidgetProvider() {

    private data class TrackerTile(
        val label: String,
        val value: String,
        val sub: String,
        val labelColor: Int,
        val valueColor: Int
    )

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
        val workout = prefs.getInt("workout", 0)
        val targetWorkout = prefs.getInt("target_workout", 45)
        val medTaken = prefs.getInt("medicine_taken", 0)
        val medTotal = prefs.getInt("medicine_total", 0)
        val weight = prefs.getFloat("weight", 70.0f)
        val targetWeight = prefs.getFloat("target_weight", 68.0f)
        val themeMode = prefs.getString("theme_mode", "light") ?: "light"

        val enabledCsv = prefs.getString(
            "enabled_trackers",
            "food,hydration,steps,workout,sleep,medicine,weight"
        ) ?: "food,hydration,steps,workout,sleep,medicine,weight"
        val enabled = enabledCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() }.toSet()

        val allTiles = LinkedHashMap<String, TrackerTile>()
        allTiles["food"] = TrackerTile(
            "CALORIES",
            String.format("%,d kcal", calories),
            String.format("Goal %,d kcal", targetCalories),
            Color.parseColor("#005C55"),
            Color.parseColor("#0F766E")
        )
        allTiles["hydration"] = TrackerTile(
            "HYDRATION",
            "$water / $targetWater",
            String.format("%.1f L water", water * 0.25f),
            Color.parseColor("#0284C7"),
            Color.parseColor("#0369A1")
        )
        allTiles["steps"] = TrackerTile(
            "STEPS",
            String.format("%,d", steps),
            String.format("Goal %,d steps", targetSteps),
            Color.parseColor("#059669"),
            Color.parseColor("#047857")
        )
        allTiles["workout"] = TrackerTile(
            "WORKOUT",
            "$workout min",
            "Goal $targetWorkout min",
            Color.parseColor("#EA580C"),
            Color.parseColor("#C2410C")
        )
        allTiles["sleep"] = TrackerTile(
            "SLEEP",
            String.format("%.1f hrs", sleep),
            String.format("Goal %.1f hrs", targetSleep),
            Color.parseColor("#7C3AED"),
            Color.parseColor("#6D28D9")
        )
        allTiles["medicine"] = TrackerTile(
            "MEDICINE",
            "$medTaken / ${maxOf(medTotal, medTaken)}",
            "Doses today",
            Color.parseColor("#DB2777"),
            Color.parseColor("#BE185D")
        )
        allTiles["weight"] = TrackerTile(
            "WEIGHT",
            String.format("%.1f kg", weight),
            String.format("Goal %.1f kg", targetWeight),
            Color.parseColor("#D97706"),
            Color.parseColor("#B45309")
        )

        val orderedKeys = listOf("food", "hydration", "steps", "workout", "sleep", "medicine", "weight")
        val activeTiles = orderedKeys
            .filter { it == "food" || enabled.contains(it) }
            .mapNotNull { allTiles[it] }
            .take(6)

        val isDark = themeMode == "dark"
        val isGlass = themeMode == "glass"
        val rootBg = when {
            isDark -> R.drawable.widget_card_dark_bg
            isGlass -> R.drawable.widget_card_glass_bg
            else -> R.drawable.widget_card_rounded_bg
        }
        val chipBg = when {
            isDark -> R.drawable.widget_metric_chip_dark_bg
            isGlass -> R.drawable.widget_metric_chip_glass_bg
            else -> R.drawable.widget_metric_chip_bg
        }

        val slotContainers = intArrayOf(
            R.id.slot_0, R.id.slot_1, R.id.slot_2, R.id.slot_3, R.id.slot_4, R.id.slot_5
        )
        val slotLabels = intArrayOf(
            R.id.slot_0_label, R.id.slot_1_label, R.id.slot_2_label,
            R.id.slot_3_label, R.id.slot_4_label, R.id.slot_5_label
        )
        val slotValues = intArrayOf(
            R.id.slot_0_value, R.id.slot_1_value, R.id.slot_2_value,
            R.id.slot_3_value, R.id.slot_4_value, R.id.slot_5_value
        )
        val slotSubs = intArrayOf(
            R.id.slot_0_sub, R.id.slot_1_sub, R.id.slot_2_sub,
            R.id.slot_3_sub, R.id.slot_4_sub, R.id.slot_5_sub
        )

        for (appWidgetId in appWidgetIds) {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                10,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val views = RemoteViews(context.packageName, R.layout.widget_master_overview).apply {
                setInt(R.id.widget_master_root, "setBackgroundResource", rootBg)
                setOnClickPendingIntent(R.id.widget_master_root, pendingIntent)
                setTextColor(
                    R.id.widget_header_title,
                    if (isDark) Color.parseColor("#2DD4BF") else Color.parseColor("#005C55")
                )
                setTextColor(
                    R.id.widget_header_badge,
                    if (isDark) Color.parseColor("#94A3B8") else Color.parseColor("#64748B")
                )
                setTextViewText(R.id.widget_header_badge, "${activeTiles.size} active")

                setViewVisibility(R.id.row_2, if (activeTiles.size > 2) View.VISIBLE else View.GONE)
                setViewVisibility(R.id.row_3, if (activeTiles.size > 4) View.VISIBLE else View.GONE)

                for (i in 0 until 6) {
                    if (i < activeTiles.size) {
                        val tile = activeTiles[i]
                        setViewVisibility(slotContainers[i], View.VISIBLE)
                        setInt(slotContainers[i], "setBackgroundResource", chipBg)
                        setTextViewText(slotLabels[i], tile.label)
                        setTextViewText(slotValues[i], tile.value)
                        setTextViewText(slotSubs[i], tile.sub)
                        setTextColor(
                            slotLabels[i],
                            if (isDark) Color.parseColor("#5EEAD4") else tile.labelColor
                        )
                        setTextColor(
                            slotValues[i],
                            if (isDark) Color.parseColor("#F1F5F9") else tile.valueColor
                        )
                        setTextColor(
                            slotSubs[i],
                            if (isDark) Color.parseColor("#94A3B8") else Color.parseColor("#64748B")
                        )
                    } else {
                        setViewVisibility(slotContainers[i], View.INVISIBLE)
                    }
                }
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
