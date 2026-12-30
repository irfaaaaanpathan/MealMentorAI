package com.mealmentor.ai

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.widget.RemoteViews

class DailyMacroRingsWidgetProvider : AppWidgetProvider() {

    private fun drawCircularRingBitmap(
        sizePx: Int,
        strokePx: Float,
        progress: Float,
        ringColorHex: String,
        trackColorHex: String,
        centerLabel: String,
        centerColorHex: String
    ): Bitmap {
        val bitmap = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val pad = strokePx / 2f + 4f
        val rect = RectF(pad, pad, sizePx - pad, sizePx - pad)

        val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor(trackColorHex)
            style = Paint.Style.STROKE
            strokeWidth = strokePx
            strokeCap = Paint.Cap.ROUND
        }
        canvas.drawOval(rect, trackPaint)

        val clamped = progress.coerceIn(0f, 1f)
        if (clamped > 0.01f) {
            val arcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor(ringColorHex)
                style = Paint.Style.STROKE
                strokeWidth = strokePx
                strokeCap = Paint.Cap.ROUND
            }
            canvas.drawArc(rect, -90f, clamped * 360f, false, arcPaint)
        }

        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor(centerColorHex)
            textSize = sizePx * 0.25f
            isFakeBoldText = true
            textAlign = Paint.Align.CENTER
        }
        val yPos = sizePx / 2f - (textPaint.descent() + textPaint.ascent()) / 2f
        canvas.drawText(centerLabel, sizePx / 2f, yPos, textPaint)
        return bitmap
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val prefs = context.getSharedPreferences("mealmentor_widget_prefs", Context.MODE_PRIVATE)
        val calories = prefs.getInt("calories", 0)
        val targetCalories = maxOf(1, prefs.getInt("target_calories", 2100))
        val protein = prefs.getInt("protein", 0)
        val targetProtein = maxOf(1, prefs.getInt("target_protein", 125))
        val carbs = prefs.getInt("carbs", 0)
        val targetCarbs = maxOf(1, prefs.getInt("target_carbs", 220))
        val fat = prefs.getInt("fat", 0)
        val targetFat = maxOf(1, prefs.getInt("target_fat", 55))
        val themeMode = prefs.getString("theme_mode", "light") ?: "light"

        val isDark = themeMode == "dark"
        val isGlass = themeMode == "glass"
        val rootBg = when {
            isDark -> R.drawable.widget_card_dark_bg
            isGlass -> R.drawable.widget_card_glass_bg
            else -> R.drawable.widget_card_rounded_bg
        }
        val trackHex = if (isDark) "#233D47" else "#E2E8F0"
        val textMainHex = if (isDark) "#F1F5F9" else "#0F172A"
        val textMutedColor = if (isDark) Color.parseColor("#94A3B8") else Color.parseColor("#64748B")

        val calPct = calories.toFloat() / targetCalories.toFloat()
        val proPct = protein.toFloat() / targetProtein.toFloat()
        val carbPct = carbs.toFloat() / targetCarbs.toFloat()
        val fatPct = fat.toFloat() / targetFat.toFloat()

        val calBmp = drawCircularRingBitmap(
            180, 18f, calPct, "#10B981", trackHex,
            "${(calPct * 100).toInt().coerceIn(0, 999)}%", textMainHex
        )
        val proBmp = drawCircularRingBitmap(
            140, 14f, proPct, "#0EA5E9", trackHex,
            "${(proPct * 100).toInt().coerceIn(0, 999)}%", textMainHex
        )
        val carbBmp = drawCircularRingBitmap(
            140, 14f, carbPct, "#F59E0B", trackHex,
            "${(carbPct * 100).toInt().coerceIn(0, 999)}%", textMainHex
        )
        val fatBmp = drawCircularRingBitmap(
            140, 14f, fatPct, "#F97316", trackHex,
            "${(fatPct * 100).toInt().coerceIn(0, 999)}%", textMainHex
        )

        for (appWidgetId in appWidgetIds) {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val pendingIntent = PendingIntent.getActivity(
                context,
                11,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val views = RemoteViews(context.packageName, R.layout.widget_daily_macro_rings).apply {
                setInt(R.id.widget_rings_root, "setBackgroundResource", rootBg)
                setOnClickPendingIntent(R.id.widget_rings_root, pendingIntent)

                setTextColor(
                    R.id.rings_header_title,
                    if (isDark) Color.parseColor("#2DD4BF") else Color.parseColor("#005C55")
                )
                setTextColor(R.id.rings_header_sub, textMutedColor)
                setTextViewText(R.id.rings_header_sub, "${maxOf(0, targetCalories - calories)} kcal left")

                setImageViewBitmap(R.id.ring_calories_img, calBmp)
                setImageViewBitmap(R.id.ring_protein_img, proBmp)
                setImageViewBitmap(R.id.ring_carbs_img, carbBmp)
                setImageViewBitmap(R.id.ring_fat_img, fatBmp)

                setTextViewText(R.id.ring_calories_val, "$calories/$targetCalories")
                setTextViewText(R.id.ring_protein_val, "${protein}/${targetProtein}g")
                setTextViewText(R.id.ring_carbs_val, "${carbs}/${targetCarbs}g")
                setTextViewText(R.id.ring_fat_val, "${fat}/${targetFat}g")

                val valColor = Color.parseColor(textMainHex)
                setTextColor(R.id.ring_calories_val, valColor)
                setTextColor(R.id.ring_protein_val, valColor)
                setTextColor(R.id.ring_carbs_val, valColor)
                setTextColor(R.id.ring_fat_val, valColor)
            }

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
