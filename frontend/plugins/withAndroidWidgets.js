const {
  withAndroidManifest,
  withStringsXml,
  withMainApplication,
  withAppBuildGradle,
  withDangerousMod,
  AndroidConfig,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Expo Config Plugin to register Android Home Screen Widgets,
 * Health Connect dependencies/permissions, and native notification bridge.
 */
const withAndroidWidgets = (config) => {
  // 1. In app/build.gradle: preserve Health Connect dependency and Windows CMake path limit
  config = withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents || '';

    if (!contents.includes('androidx.health.connect:connect-client')) {
      contents = contents.replace(
        'implementation("com.facebook.react:react-android")',
        'implementation("com.facebook.react:react-android")\n    implementation("androidx.health.connect:connect-client:1.1.0")'
      );
    }

    if (!contents.includes('CMAKE_OBJECT_PATH_MAX=220')) {
      contents = contents.replace(
        /(buildConfigField\s+"String",\s+"REACT_NATIVE_RELEASE_LEVEL".*?\n)/,
        `$1\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=220"\n            }\n        }\n`
      );
    }

    config.modResults.contents = contents;
    return config;
  });

  // 2. In AndroidManifest.xml: Health Connect permissions/queries/rationale + Widget receivers
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    // Preserve <uses-sdk tools:overrideLibrary="androidx.health.connect.client" />
    if (!manifest['uses-sdk']) {
      manifest['uses-sdk'] = [
        { $: { 'tools:overrideLibrary': 'androidx.health.connect.client' } },
      ];
    } else if (
      !manifest['uses-sdk'].some(
        (u) => u.$ && u.$['tools:overrideLibrary'] === 'androidx.health.connect.client'
      )
    ) {
      manifest['uses-sdk'][0].$['tools:overrideLibrary'] = 'androidx.health.connect.client';
    }

    // Extra permissions needed by Health Connect & Android 13+ Push Notifications
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    const extraPermissions = [
      'android.permission.ACTIVITY_RECOGNITION',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.health.READ_STEPS',
      'android.permission.health.READ_HYDRATION',
      'android.permission.health.READ_SLEEP',
      'android.permission.health.READ_EXERCISE',
      'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
      'android.permission.health.READ_WEIGHT',
    ];
    for (const perm of extraPermissions) {
      if (!manifest['uses-permission'].some((p) => p.$?.['android:name'] === perm)) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }

    // Queries for Health Connect / Google Fit / Samsung Health
    manifest.queries = manifest.queries || [{}];
    const queryRoot = manifest.queries[0];
    queryRoot.package = queryRoot.package || [];
    for (const pkg of [
      'com.google.android.apps.healthdata',
      'com.google.android.apps.fitness',
      'com.sec.android.app.shealth',
    ]) {
      if (!queryRoot.package.some((p) => p.$?.['android:name'] === pkg)) {
        queryRoot.package.push({ $: { 'android:name': pkg } });
      }
    }
    queryRoot.intent = queryRoot.intent || [];
    if (
      !queryRoot.intent.some((i) =>
        i.action?.some((a) => a.$?.['android:name'] === 'android.health.connect.action.HEALTH_HOME_SETTINGS')
      )
    ) {
      queryRoot.intent.push({
        action: [{ $: { 'android:name': 'android.health.connect.action.HEALTH_HOME_SETTINGS' } }],
      });
    }

    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults
    );

    // Health Connect rationale intent-filters on MainActivity
    if (Array.isArray(mainApplication.activity)) {
      const mainAct = mainApplication.activity.find(
        (a) => a.$?.['android:name'] === '.MainActivity'
      );
      if (mainAct) {
        mainAct['intent-filter'] = mainAct['intent-filter'] || [];
        if (
          !mainAct['intent-filter'].some((f) =>
            f.action?.some((a) => a.$?.['android:name'] === 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE')
          )
        ) {
          mainAct['intent-filter'].push({
            action: [{ $: { 'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE' } }],
          });
        }
        if (
          !mainAct['intent-filter'].some((f) =>
            f.action?.some((a) => a.$?.['android:name'] === 'android.intent.action.VIEW_PERMISSION_USAGE')
          )
        ) {
          mainAct['intent-filter'].push({
            action: [{ $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' } }],
            category: [{ $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' } }],
          });
        }
      }
    }

    if (!mainApplication.receiver) {
      mainApplication.receiver = [];
    }

    const receivers = mainApplication.receiver;

    const addReceiver = (name, label, xmlResource) => {
      const exists = receivers.some(
        (r) =>
          r.$['android:name'] === name ||
          r.$['android:name'] === `.${name.split('.').pop()}`
      );
      if (!exists) {
        receivers.push({
          $: {
            'android:name': name,
            'android:exported': 'true',
            'android:label': label,
          },
          'intent-filter': [
            {
              action: [
                {
                  $: {
                    'android:name': 'android.appwidget.action.APPWIDGET_UPDATE',
                  },
                },
              ],
            },
          ],
          'meta-data': [
            {
              $: {
                'android:name': 'android.appwidget.provider',
                'android:resource': xmlResource,
              },
            },
          ],
        });
      }
    };

    addReceiver(
      'com.mealmentor.ai.MasterOverviewWidgetProvider',
      'MealMentor AI - Daily Trackers',
      '@xml/widget_master_overview_info'
    );

    addReceiver(
      'com.mealmentor.ai.DailyMacroRingsWidgetProvider',
      'MealMentor AI - Daily Overview Rings',
      '@xml/widget_daily_macro_rings_info'
    );

    addReceiver(
      'com.mealmentor.ai.ScanFoodWidgetProvider',
      'MealMentor AI - Scan Food',
      '@xml/widget_scan_food_info'
    );

    return config;
  });

  // 3. In strings.xml: add widget descriptions
  config = withStringsXml(config, (config) => {
    config.modResults = AndroidConfig.Strings.setStringItem(
      [
        {
          $: { name: 'widget_master_desc' },
          _: 'MealMentor AI - Dynamic Daily Trackers Master Dashboard',
        },
        {
          $: { name: 'widget_rings_desc' },
          _: 'MealMentor AI - Daily Calories, Protein, Carbs & Fat Circular Rings',
        },
        {
          $: { name: 'widget_scan_food_desc' },
          _: 'MealMentor AI - Instant AI Food Scanner',
        },
      ],
      config.modResults
    );
    return config;
  });

  // 4. Ensure WidgetBridgePackage is registered in MainApplication.kt
  config = withMainApplication(config, (config) => {
    let contents = config.modResults.contents || '';
    if (!contents.includes('WidgetBridgePackage()')) {
      if (contents.includes('packages.apply {')) {
        contents = contents.replace(
          'packages.apply {',
          'packages.apply {\n              add(WidgetBridgePackage())'
        );
      } else if (contents.includes('PackageList(this).packages.apply {')) {
        contents = contents.replace(
          'PackageList(this).packages.apply {',
          'PackageList(this).packages.apply {\n              add(WidgetBridgePackage())'
        );
      }
      config.modResults.contents = contents;
    }
    return config;
  });

  // 5. Dangerous Mod: copy layout, xml, drawables, and Kotlin files into android project
  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const androidRoot = path.join(projectRoot, 'android');
      const assetsRoot = path.join(projectRoot, 'widget-assets');

      const javaDir = path.join(
        androidRoot,
        'app',
        'src',
        'main',
        'java',
        'com',
        'mealmentor',
        'ai'
      );
      const resXmlDir = path.join(androidRoot, 'app', 'src', 'main', 'res', 'xml');
      const resLayoutDir = path.join(
        androidRoot,
        'app',
        'src',
        'main',
        'res',
        'layout'
      );
      const resDrawableDir = path.join(
        androidRoot,
        'app',
        'src',
        'main',
        'res',
        'drawable'
      );

      fs.mkdirSync(javaDir, { recursive: true });
      fs.mkdirSync(resXmlDir, { recursive: true });
      fs.mkdirSync(resLayoutDir, { recursive: true });
      fs.mkdirSync(resDrawableDir, { recursive: true });

      if (fs.existsSync(assetsRoot)) {
        const kotlinFiles = [
          'MasterOverviewWidgetProvider.kt',
          'DailyMacroRingsWidgetProvider.kt',
          'ScanFoodWidgetProvider.kt',
          'WidgetBridgeModule.kt',
          'WidgetBridgePackage.kt',
          'HealthConnectModule.kt',
          'NotificationBridgeModule.kt',
        ];
        kotlinFiles.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(javaDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });

        const xmls = [
          'widget_master_overview_info.xml',
          'widget_daily_macro_rings_info.xml',
          'widget_scan_food_info.xml',
        ];
        xmls.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(resXmlDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });

        const layouts = [
          'widget_master_overview.xml',
          'widget_daily_macro_rings.xml',
          'widget_scan_food.xml',
        ];
        layouts.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(resLayoutDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });

        const drawables = [
          'widget_card_rounded_bg.xml',
          'widget_card_dark_bg.xml',
          'widget_card_glass_bg.xml',
          'widget_metric_chip_bg.xml',
          'widget_metric_chip_dark_bg.xml',
          'widget_metric_chip_glass_bg.xml',
          'widget_accent_btn_bg.xml',
        ];
        drawables.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(resDrawableDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });
      }

      return config;
    },
  ]);

  return config;
};

module.exports = withAndroidWidgets;
