const {
  withAndroidManifest,
  withStringsXml,
  withDangerousMod,
  AndroidConfig,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Expo Config Plugin to register and copy Android Home Screen Widgets
 */
const withAndroidWidgets = (config) => {
  // 1. In Manifest: add the AppWidget receivers
  config = withAndroidManifest(config, (config) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults
    );

    if (!mainApplication.receiver) {
      mainApplication.receiver = [];
    }

    const receivers = mainApplication.receiver;

    // Helper to find or add receiver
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
      'MealMentor AI - Master Overview',
      '@xml/widget_master_overview_info'
    );

    addReceiver(
      'com.mealmentor.ai.QuickTrackersWidgetProvider',
      'MealMentor AI - Quick Trackers',
      '@xml/widget_quick_trackers_info'
    );

    addReceiver(
      'com.mealmentor.ai.ScanFoodWidgetProvider',
      'MealMentor AI - Scan Food',
      '@xml/widget_scan_food_info'
    );

    return config;
  });

  // 2. In strings.xml: add widget descriptions
  config = withStringsXml(config, (config) => {
    config.modResults = AndroidConfig.Strings.setStringItem(
      [
        {
          $: { name: 'widget_master_desc' },
          _: 'MealMentor AI - Daily Master Overview Bento Dashboard',
        },
        {
          $: { name: 'widget_trackers_desc' },
          _: 'MealMentor AI - Quick Steps, Hydration and Calorie Tracker',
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

  // 3. Dangerous Mod: ensure layout, xml, drawables, and Kotlin files are copied to android project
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
        // Copy Kotlin files
        const kotlinFiles = [
          'MasterOverviewWidgetProvider.kt',
          'QuickTrackersWidgetProvider.kt',
          'ScanFoodWidgetProvider.kt',
          'WidgetBridgeModule.kt',
          'WidgetBridgePackage.kt',
        ];
        kotlinFiles.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(javaDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });

        // Copy XML descriptors
        const xmls = [
          'widget_master_overview_info.xml',
          'widget_quick_trackers_info.xml',
          'widget_scan_food_info.xml',
        ];
        xmls.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(resXmlDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });

        // Copy Layouts
        const layouts = [
          'widget_master_overview.xml',
          'widget_quick_trackers.xml',
          'widget_scan_food.xml',
        ];
        layouts.forEach((file) => {
          const src = path.join(assetsRoot, file);
          const dest = path.join(resLayoutDir, file);
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });

        // Copy Drawables
        const drawables = [
          'widget_card_rounded_bg.xml',
          'widget_metric_chip_bg.xml',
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
