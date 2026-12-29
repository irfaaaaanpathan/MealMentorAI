package com.mealmentor.ai

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HydrationRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class HealthConnectModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val REQUEST_HEALTH_PERMISSIONS = 9401
    }

    private var pendingPermissionPromise: Promise? = null
    private val ioScope = CoroutineScope(Dispatchers.IO)

    private val requiredPermissions = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(HydrationRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class)
    )

    private val activityEventListener: ActivityEventListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode == REQUEST_HEALTH_PERMISSIONS) {
                val promise = pendingPermissionPromise
                pendingPermissionPromise = null
                if (promise != null) {
                    ioScope.launch {
                        readTodayMetrics(promise)
                    }
                }
            }
        }
    }

    init {
        reactContext.addActivityEventListener(activityEventListener)
    }

    override fun getName(): String = "HealthConnectBridge"

    private fun detectInstalledHealthApps(): List<String> {
        val pm = reactApplicationContext.packageManager
        val candidates = listOf(
            "com.google.android.apps.healthdata" to "Health Connect",
            "com.google.android.apps.fitness" to "Google Fit",
            "com.sec.android.app.shealth" to "Samsung Health"
        )
        val found = mutableListOf<String>()
        for ((pkg, label) in candidates) {
            try {
                pm.getPackageInfo(pkg, 0)
                found.add(label)
            } catch (_: Exception) {
            }
        }
        return found
    }

    @ReactMethod
    fun getAvailability(promise: Promise) {
        try {
            val map = Arguments.createMap()
            val installed = Arguments.createArray()
            detectInstalledHealthApps().forEach { installed.pushString(it) }
            map.putArray("installedApps", installed)

            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                map.putBoolean("available", false)
                map.putString("status", "UNSUPPORTED_OS")
                promise.resolve(map)
                return
            }

            val sdkStatus = HealthConnectClient.getSdkStatus(reactApplicationContext)
            map.putBoolean("available", sdkStatus == HealthConnectClient.SDK_AVAILABLE)
            val statusStr = when (sdkStatus) {
                HealthConnectClient.SDK_AVAILABLE -> "AVAILABLE"
                HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "UPDATE_REQUIRED"
                else -> "UNAVAILABLE"
            }
            map.putString("status", statusStr)
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("HC_AVAIL_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun requestPermissionsAndSync(promise: Promise) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            val fallback = Arguments.createMap()
            fallback.putBoolean("connected", false)
            fallback.putString("reason", "Android 8.0+ required for Health Connect")
            promise.resolve(fallback)
            return
        }

        val sdkStatus = HealthConnectClient.getSdkStatus(reactApplicationContext)
        if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
            val res = Arguments.createMap()
            res.putBoolean("connected", false)
            res.putString(
                "reason",
                if (sdkStatus == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) "UPDATE_REQUIRED" else "UNAVAILABLE"
            )
            promise.resolve(res)
            return
        }

        ioScope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(reactApplicationContext)
                val granted = client.permissionController.getGrantedPermissions()
                if (granted.containsAll(requiredPermissions)) {
                    readTodayMetrics(promise)
                } else {
                    val activity = reactApplicationContext.currentActivity
                    if (activity == null) {
                        readTodayMetrics(promise)
                        return@launch
                    }
                    pendingPermissionPromise = promise
                    val contract = PermissionController.createRequestPermissionResultContract()
                    val intent = contract.createIntent(reactApplicationContext, requiredPermissions)
                    activity.startActivityForResult(intent, REQUEST_HEALTH_PERMISSIONS)
                }
            } catch (e: Exception) {
                pendingPermissionPromise = null
                val res = Arguments.createMap()
                res.putBoolean("connected", false)
                res.putString("reason", e.message ?: "Health Connect error")
                promise.resolve(res)
            }
        }
    }

    private suspend fun readTodayMetrics(promise: Promise) {
        val result = Arguments.createMap()
        try {
            val client = HealthConnectClient.getOrCreate(reactApplicationContext)
            val granted = client.permissionController.getGrantedPermissions()
            val zone = ZoneId.systemDefault()
            val startOfDay = LocalDate.now(zone).atStartOfDay(zone).toInstant()
            val now = Instant.now()
            val sleepStart = startOfDay.minus(Duration.ofHours(12))

            var totalSteps = 0L
            if (granted.contains(HealthPermission.getReadPermission(StepsRecord::class))) {
                val stepsResp = client.readRecords(
                    ReadRecordsRequest(
                        StepsRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(startOfDay, now)
                    )
                )
                totalSteps = stepsResp.records.sumOf { it.count }
            }

            var totalWaterLiters = 0.0
            if (granted.contains(HealthPermission.getReadPermission(HydrationRecord::class))) {
                val waterResp = client.readRecords(
                    ReadRecordsRequest(
                        HydrationRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(startOfDay, now)
                    )
                )
                totalWaterLiters = waterResp.records.sumOf { it.volume.inLiters }
            }

            var totalSleepHours = 0.0
            if (granted.contains(HealthPermission.getReadPermission(SleepSessionRecord::class))) {
                val sleepResp = client.readRecords(
                    ReadRecordsRequest(
                        SleepSessionRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(sleepStart, now)
                    )
                )
                val sleepMins = sleepResp.records.sumOf {
                    Duration.between(it.startTime, it.endTime).toMinutes()
                }
                totalSleepHours = Math.round((sleepMins / 60.0) * 10.0) / 10.0
            }

            var workoutMinutes = 0L
            if (granted.contains(HealthPermission.getReadPermission(ExerciseSessionRecord::class))) {
                val exResp = client.readRecords(
                    ReadRecordsRequest(
                        ExerciseSessionRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(startOfDay, now)
                    )
                )
                workoutMinutes = exResp.records.sumOf {
                    Duration.between(it.startTime, it.endTime).toMinutes()
                }
            }

            var workoutCalories = 0.0
            if (granted.contains(HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class))) {
                val calResp = client.readRecords(
                    ReadRecordsRequest(
                        ActiveCaloriesBurnedRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(startOfDay, now)
                    )
                )
                workoutCalories = calResp.records.sumOf { it.energy.inKilocalories }
            }

            var latestWeightKg = 0.0
            if (granted.contains(HealthPermission.getReadPermission(WeightRecord::class))) {
                val weightResp = client.readRecords(
                    ReadRecordsRequest(
                        WeightRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(now.minus(Duration.ofDays(30)), now)
                    )
                )
                val latest = weightResp.records.maxByOrNull { it.time }
                if (latest != null) {
                    latestWeightKg = Math.round(latest.weight.inKilograms * 10.0) / 10.0
                }
            }

            result.putBoolean("connected", granted.isNotEmpty())
            result.putInt("grantedCount", granted.size)
            result.putDouble("steps", totalSteps.toDouble())
            result.putDouble("waterLiters", Math.round(totalWaterLiters * 100.0) / 100.0)
            result.putInt("waterGlasses", Math.round(totalWaterLiters / 0.25).toInt())
            result.putDouble("sleepHours", totalSleepHours)
            result.putInt("workoutMinutes", workoutMinutes.toInt())
            result.putInt("workoutCalories", Math.round(workoutCalories).toInt())
            result.putDouble("weightKg", latestWeightKg)
            promise.resolve(result)
        } catch (e: Exception) {
            result.putBoolean("connected", false)
            result.putString("reason", e.message ?: "Could not read Health Connect data")
            promise.resolve(result)
        }
    }

    @ReactMethod
    fun openHealthApp(promise: Promise) {
        try {
            val ctx = reactApplicationContext
            val pm = ctx.packageManager

            // 1. Android 14+ system Health Connect settings
            val hcSettingsIntent = Intent("android.health.connect.action.HEALTH_HOME_SETTINGS").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            if (hcSettingsIntent.resolveActivity(pm) != null) {
                ctx.startActivity(hcSettingsIntent)
                promise.resolve("Health Connect")
                return
            }

            // 2. Installed Google Health Connect, Google Fit, or Samsung Health
            val apps = listOf(
                "com.google.android.apps.healthdata" to "Health Connect",
                "com.google.android.apps.fitness" to "Google Fit",
                "com.sec.android.app.shealth" to "Samsung Health"
            )
            for ((pkg, label) in apps) {
                val launch = pm.getLaunchIntentForPackage(pkg)
                if (launch != null) {
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    ctx.startActivity(launch)
                    promise.resolve(label)
                    return
                }
            }

            // 3. Fallback: open Health Connect on Play Store
            val storeIntent = Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata")
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            ctx.startActivity(storeIntent)
            promise.resolve("Play Store (Health Connect)")
        } catch (e: Exception) {
            try {
                val settingsIntent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.fromParts("package", reactApplicationContext.packageName, null)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(settingsIntent)
                promise.resolve("App Settings")
            } catch (_: Exception) {
                promise.reject("OPEN_HEALTH_ERR", e.message, e)
            }
        }
    }
}
