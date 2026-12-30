#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(IosWidgetBridge, NSObject)

RCT_EXTERN_METHOD(updateWidgetJson:(NSString *)jsonStr)

@end
