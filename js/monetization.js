// Empty-shell monetization interface. Nothing here is wired to any
// real ad network or platform SDK yet - this just gives the rest of
// the codebase a stable place to call into later (e.g. "show an
// interstitial between runs") without needing a rewrite.
//
// Do not integrate a specific SDK here until that's explicitly decided.

class MonetizationManager {
  async showInterstitial() {
    // no-op in prototype
    return Promise.resolve();
  }

  async showRewardedAd() {
    // no-op in prototype
    return Promise.resolve({ granted: false });
  }

  trackEvent(_name, _params) {
    // no-op in prototype (future: analytics hook)
  }
}

export const monetization = new MonetizationManager();
