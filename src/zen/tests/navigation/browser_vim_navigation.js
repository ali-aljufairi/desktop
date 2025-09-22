/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

'use strict';

// Test vim-like navigation functionality
add_task(async function test_vim_navigation_activation() {
  // Open a new tab to trigger vim mode
  let newTab = await BrowserTestUtils.openNewForegroundTab(gBrowser, 'about:blank');
  
  // Wait a bit for the vim navigation to potentially activate
  await TestUtils.waitForTick();
  
  // Check if vim navigation manager exists
  ok(window.gZenVimNavigation, 'gZenVimNavigation should be available');
  
  // Clean up
  BrowserTestUtils.removeTab(newTab);
});

add_task(async function test_vim_navigation_methods() {
  // Test that the navigation methods exist and can be called
  ok(typeof window.gZenVimNavigation.navigateUp === 'function', 'navigateUp method should exist');
  ok(typeof window.gZenVimNavigation.navigateDown === 'function', 'navigateDown method should exist');
  ok(typeof window.gZenVimNavigation.activateCurrentElement === 'function', 'activateCurrentElement method should exist');
  
  // Test calling methods when vim mode is not active (should not throw)
  try {
    window.gZenVimNavigation.navigateUp();
    window.gZenVimNavigation.navigateDown();
    window.gZenVimNavigation.activateCurrentElement();
    ok(true, 'Navigation methods should not throw when vim mode is inactive');
  } catch (e) {
    ok(false, 'Navigation methods should not throw: ' + e.message);
  }
});