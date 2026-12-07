// Minimal ambient declarations so the TypeScript sources compile with zero
// network dependencies (installing miniprogram-api-typings is not required to
// build or test this page). Only the APIs this project actually calls.

interface WxToastOpts {
  title: string;
  icon?: string;
}

declare const wx: {
  showToast(opts: WxToastOpts): void;
  showModal(opts: {
    title: string;
    content: string;
    confirmText?: string;
    cancelText?: string;
    confirmColor?: string;
    success?: (res: { confirm: boolean; cancel: boolean }) => void;
  }): void;
  previewImage(opts: { current: string; urls: string[] }): void;
  navigateTo(opts: { url: string }): void;
  login(opts: { success?: () => void; fail?: () => void }): void;
  makePhoneCall(opts: { phoneNumber: string; fail?: () => void }): void;
  stopPullDownRefresh(): void;
};

declare function App(opts: Record<string, unknown>): void;
declare function getApp(): { globalData: { authorized: boolean } };

// Page(): top-level methods get `this` = PageInstance, extra properties
// (this.api, this.likeManager) allowed through the index signature.
interface PageInstance {
  data: Record<string, any>;
  setData(patch: Record<string, unknown>, callback?: () => void): void;
  [key: string]: any;
}
declare function Page(opts: { data?: Record<string, any> } & ThisType<PageInstance> & Record<string, any>): void;

// Component(): methods receive `this` = ComponentInstance; observers use
// explicit any this (nested object, no ThisType propagation needed).
interface ComponentInstance {
  data: Record<string, any>;
  properties: Record<string, any>;
  setData(patch: Record<string, unknown>, callback?: () => void): void;
  triggerEvent(name: string, detail?: Record<string, any>): void;
  [key: string]: any;
}
declare function Component(opts: {
  properties?: Record<string, any>;
  data?: Record<string, any>;
  observers?: Record<string, (this: any, ...args: any[]) => void>;
  methods?: Record<string, (this: ComponentInstance, ...args: any[]) => void>;
}): void;
