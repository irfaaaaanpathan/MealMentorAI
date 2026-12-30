const {
  withInfoPlist,
  withEntitlementsPlist,
  withXcodeProject,
  withDangerousMod,
  IOSConfig,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const APP_GROUP_ID = 'group.com.mealmentor.ai';
const WIDGET_TARGET_NAME = 'MealMentorWidgets';

function ensureWidgetEntitlementsFile(filePath) {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>com.apple.security.application-groups</key>
\t<array>
\t\t<string>${APP_GROUP_ID}</string>
\t</array>
</dict>
</plist>
`;
  fs.writeFileSync(filePath, xml, 'utf8');
}

const withIosWidgets = (config) => {
  const mainBundleId = config?.ios?.bundleIdentifier || 'com.mealmentor.ai';
  const widgetBundleId = `${mainBundleId}.widgets`;
  const appVersion = config?.version || '1.1.4';

  // 0. Fix Expo SDK 58 SceneDelegate class lookup mismatch & expose ALTAppGroups for SideStore/AltStore:
  // Expo template's SceneDelegate.swift uses `@objc(SceneDelegate)`, which registers
  // the Objective-C runtime class as `"SceneDelegate"` (without `$(PRODUCT_MODULE_NAME).`).
  // Also declare ALTAppGroups so on-device signers (SideStore/AltStore) can remap App Groups on unsigned IPAs.
  config = withInfoPlist(config, (modConfig) => {
    const manifest = modConfig.modResults.UIApplicationSceneManifest;
    const configs = manifest?.UISceneConfigurations?.UIWindowSceneSessionRoleApplication;
    if (Array.isArray(configs) && configs.length > 0) {
      configs[0].UISceneDelegateClassName = 'SceneDelegate';
    }
    const altGroups = modConfig.modResults.ALTAppGroups || [];
    if (!altGroups.includes(APP_GROUP_ID)) {
      altGroups.push(APP_GROUP_ID);
    }
    modConfig.modResults.ALTAppGroups = altGroups;
    return modConfig;
  });

  // 1. Add App Group entitlement to main iOS app
  config = withEntitlementsPlist(config, (modConfig) => {
    const groups = modConfig.modResults['com.apple.security.application-groups'] || [];
    if (!groups.includes(APP_GROUP_ID)) {
      groups.push(APP_GROUP_ID);
    }
    modConfig.modResults['com.apple.security.application-groups'] = groups;
    return modConfig;
  });

  // 2. Copy native bridge & WidgetKit files into ios/ before Xcode project wiring
  config = withDangerousMod(config, [
    'ios',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const iosRoot = modConfig.modRequest.platformProjectRoot;
      const projectName = modConfig.modRequest.projectName || 'MealMentorAI';
      const assetsDir = path.join(projectRoot, 'ios-widget-assets');

      // Copy JS-to-Swift bridge into main app folder
      const mainAppDir = path.join(iosRoot, projectName);
      fs.mkdirSync(mainAppDir, { recursive: true });
      for (const file of ['IosWidgetBridge.swift', 'IosWidgetBridge.m']) {
        const src = path.join(assetsDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(mainAppDir, file));
        }
      }

      // Ensure SceneDelegate.swift cleanly exposes @objc(SceneDelegate) & guards against double RN root initialization
      const sceneDelegatePath = path.join(mainAppDir, 'SceneDelegate.swift');
      if (fs.existsSync(sceneDelegatePath)) {
        const sceneSwift = `internal import Expo
import UIKit

@objc(SceneDelegate)
class SceneDelegate: ExpoAppSceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    if self.window?.rootViewController != nil {
      if let windowScene = scene as? UIWindowScene {
        self.window?.windowScene = windowScene
      }
      self.window?.makeKeyAndVisible()
      return
    }
    super.scene(scene, willConnectTo: session, options: connectionOptions)
    window?.makeKeyAndVisible()
  }
}
`;
        fs.writeFileSync(sceneDelegatePath, sceneSwift, 'utf8');
      }

      // Copy WidgetKit Extension source & Info.plist
      const widgetDir = path.join(iosRoot, WIDGET_TARGET_NAME);
      fs.mkdirSync(widgetDir, { recursive: true });
      const swiftSrc = path.join(assetsDir, 'MealMentorWidgets.swift');
      if (fs.existsSync(swiftSrc)) {
        fs.copyFileSync(swiftSrc, path.join(widgetDir, 'MealMentorWidgets.swift'));
      }
      const plistSrc = path.join(assetsDir, 'WidgetInfo.plist');
      if (fs.existsSync(plistSrc)) {
        fs.copyFileSync(plistSrc, path.join(widgetDir, 'Info.plist'));
      }
      ensureWidgetEntitlementsFile(path.join(widgetDir, `${WIDGET_TARGET_NAME}.entitlements`));

      return modConfig;
    },
  ]);

  // 3. Wire IosWidgetBridge into main target & add MealMentorWidgets extension target
  config = withXcodeProject(config, (modConfig) => {
    const project = modConfig.modResults;
    const projectName = modConfig.modRequest.projectName || 'MealMentorAI';
    const mainTarget = IOSConfig.XcodeUtils.getApplicationNativeTarget({
      project,
      projectName,
    });
    const mainTargetUuid = mainTarget?.uuid || project.getFirstTarget()?.uuid;

    // Add bridge files to main app group + Sources build phase (idempotent)
    for (const file of ['IosWidgetBridge.swift', 'IosWidgetBridge.m']) {
      const relPath = `${projectName}/${file}`;
      if (!project.hasFile(relPath) && !project.hasFile(file)) {
        IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
          filepath: relPath,
          groupName: projectName,
          project,
          targetUuid: mainTargetUuid,
        });
      }
    }

    // Add MealMentorWidgets app_extension target once
    const existingWidgetTarget = project.pbxTargetByName(WIDGET_TARGET_NAME);
    if (!existingWidgetTarget) {
      const widgetTarget = project.addTarget(
        WIDGET_TARGET_NAME,
        'app_extension',
        WIDGET_TARGET_NAME,
        widgetBundleId
      );

      const widgetGroup = project.addPbxGroup(
        ['MealMentorWidgets.swift', 'Info.plist', `${WIDGET_TARGET_NAME}.entitlements`],
        WIDGET_TARGET_NAME,
        WIDGET_TARGET_NAME
      );

      const firstProject = project.getFirstProject();
      const rootMainGroupKey = firstProject?.firstProject?.mainGroup;
      if (rootMainGroupKey && widgetGroup?.uuid) {
        project.addToPbxGroup(widgetGroup.uuid, rootMainGroupKey);
      }

      // Add Sources build phase & compile MealMentorWidgets.swift
      project.addBuildPhase(
        ['MealMentorWidgets.swift'],
        'PBXSourcesBuildPhase',
        'Sources',
        widgetTarget.uuid
      );

      // Link WidgetKit & SwiftUI frameworks to widget extension
      project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', widgetTarget.uuid);
      project.addFramework('WidgetKit.framework', {
        target: widgetTarget.uuid,
        link: true,
      });
      project.addFramework('SwiftUI.framework', {
        target: widgetTarget.uuid,
        link: true,
      });

      // Configure build settings on the new extension target
      const configurations = project.pbxXCBuildConfigurationSection();
      const buildConfigListUuid = widgetTarget.pbxNativeTarget.buildConfigurationList;
      const buildConfigList = project.pbxXCConfigurationList()[buildConfigListUuid];
      if (buildConfigList && Array.isArray(buildConfigList.buildConfigurations)) {
        for (const cfgRef of buildConfigList.buildConfigurations) {
          const cfg = configurations[cfgRef.value];
          if (cfg && cfg.buildSettings) {
            cfg.buildSettings.IPHONEOS_DEPLOYMENT_TARGET = '16.4';
            cfg.buildSettings.SWIFT_VERSION = '5.0';
            cfg.buildSettings.TARGETED_DEVICE_FAMILY = '"1,2"';
            cfg.buildSettings.PRODUCT_BUNDLE_IDENTIFIER = `"${widgetBundleId}"`;
            cfg.buildSettings.INFOPLIST_FILE = `"${WIDGET_TARGET_NAME}/Info.plist"`;
            cfg.buildSettings.CODE_SIGN_ENTITLEMENTS = `"${WIDGET_TARGET_NAME}/${WIDGET_TARGET_NAME}.entitlements"`;
            cfg.buildSettings.SKIP_INSTALL = 'YES';
            cfg.buildSettings.GENERATE_INFOPLIST_FILE = 'NO';
            cfg.buildSettings.CURRENT_PROJECT_VERSION = '1';
            cfg.buildSettings.MARKETING_VERSION = `"${appVersion}"`;
            cfg.buildSettings.CODE_SIGNING_ALLOWED = 'NO';
            cfg.buildSettings.LD_RUNPATH_SEARCH_PATHS = '"$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks"';
          }
        }
      }
    }

    return modConfig;
  });

  return config;
};

module.exports = withIosWidgets;
