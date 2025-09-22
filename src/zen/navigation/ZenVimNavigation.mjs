// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

{
  class nsZenVimNavigation extends nsZenDOMOperatedFeature {
    #isVimModeActive = false;
    #currentIndex = 0;
    #navigableElements = [];

    init() {
      // Listen for CMD+T (new tab) to activate vim mode
      document.addEventListener('keydown', this.onKeyDown.bind(this));
      
      // Listen for tab switching events to deactivate vim mode
      window.addEventListener('TabSelect', this.deactivateVimMode.bind(this));
      
      // Listen for clicks to deactivate vim mode
      document.addEventListener('click', this.deactivateVimMode.bind(this));
    }

    onKeyDown(event) {
      // Check if CMD+T (or Ctrl+T on non-Mac) is pressed
      const isCmdT = (event.key === 't' || event.key === 'T') && 
                     ((event.metaKey && !event.ctrlKey) || // Mac CMD+T
                      (!event.metaKey && event.ctrlKey));  // Windows/Linux Ctrl+T

      if (isCmdT) {
        // Delay activation to allow new tab to be created first
        setTimeout(() => {
          this.activateVimMode();
        }, 100);
      }
    }

    activateVimMode() {
      this.#isVimModeActive = true;
      this.#currentIndex = 0;
      this.updateNavigableElements();
      this.highlightCurrentElement();
    }

    deactivateVimMode() {
      if (this.#isVimModeActive) {
        this.#isVimModeActive = false;
        this.clearHighlights();
        this.#navigableElements = [];
        this.#currentIndex = 0;
      }
    }

    updateNavigableElements() {
      // Find all focusable/clickable elements in the current view
      // This includes tabs, toolbar buttons, links, etc.
      this.#navigableElements = [];

      // Get current tab content or start page elements
      const currentBrowser = gBrowser.selectedBrowser;
      if (currentBrowser && currentBrowser.contentDocument) {
        const doc = currentBrowser.contentDocument;
        
        // Find common navigable elements
        const selectors = [
          'a[href]',
          'button:not([disabled])',
          'input:not([disabled])',
          'select:not([disabled])',
          'textarea:not([disabled])',
          '[tabindex]:not([tabindex="-1"])',
          '.newtab-cell', // Firefox new tab page elements
          '.top-site-outer', // Firefox top sites
          '.search-wrapper', // Search boxes
        ];

        for (const selector of selectors) {
          const elements = doc.querySelectorAll(selector);
          this.#navigableElements.push(...Array.from(elements));
        }
      }

      // Also include browser UI elements like tabs
      const tabElements = document.querySelectorAll('.tabbrowser-tab:not([hidden])');
      this.#navigableElements.push(...Array.from(tabElements));

      // Include other UI elements like toolbar buttons
      const toolbarButtons = document.querySelectorAll('toolbarbutton:not([hidden]):not([disabled])');
      this.#navigableElements.push(...Array.from(toolbarButtons));

      // Remove duplicates and sort by position
      this.#navigableElements = [...new Set(this.#navigableElements)];
      this.sortElementsByPosition();
    }

    sortElementsByPosition() {
      this.#navigableElements.sort((a, b) => {
        const rectA = a.getBoundingClientRect();
        const rectB = b.getBoundingClientRect();
        
        // Sort by vertical position first, then horizontal
        if (Math.abs(rectA.top - rectB.top) > 10) {
          return rectA.top - rectB.top;
        }
        return rectA.left - rectB.left;
      });
    }

    navigateUp() {
      if (!this.#isVimModeActive || this.#navigableElements.length === 0) {
        return;
      }

      this.clearHighlights();
      this.#currentIndex = Math.max(0, this.#currentIndex - 1);
      this.highlightCurrentElement();
    }

    navigateDown() {
      if (!this.#isVimModeActive || this.#navigableElements.length === 0) {
        return;
      }

      this.clearHighlights();
      this.#currentIndex = Math.min(this.#navigableElements.length - 1, this.#currentIndex + 1);
      this.highlightCurrentElement();
    }

    highlightCurrentElement() {
      if (this.#currentIndex >= 0 && this.#currentIndex < this.#navigableElements.length) {
        const element = this.#navigableElements[this.#currentIndex];
        this.addHighlight(element);
        
        // Scroll element into view if needed
        element.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'nearest', 
          inline: 'nearest' 
        });
      }
    }

    addHighlight(element) {
      element.style.outline = '2px solid #0078d4';
      element.style.outlineOffset = '2px';
      element.setAttribute('zen-vim-highlighted', 'true');
    }

    clearHighlights() {
      const highlighted = document.querySelectorAll('[zen-vim-highlighted]');
      highlighted.forEach(el => {
        el.style.outline = '';
        el.style.outlineOffset = '';
        el.removeAttribute('zen-vim-highlighted');
      });

      // Also clear highlights in content documents
      const currentBrowser = gBrowser.selectedBrowser;
      if (currentBrowser && currentBrowser.contentDocument) {
        const contentHighlighted = currentBrowser.contentDocument.querySelectorAll('[zen-vim-highlighted]');
        contentHighlighted.forEach(el => {
          el.style.outline = '';
          el.style.outlineOffset = '';
          el.removeAttribute('zen-vim-highlighted');
        });
      }
    }

    // Method to activate the currently highlighted element
    activateCurrentElement() {
      if (this.#currentIndex >= 0 && this.#currentIndex < this.#navigableElements.length) {
        const element = this.#navigableElements[this.#currentIndex];
        
        // Simulate a click or activation
        if (element.click) {
          element.click();
        } else if (element.focus) {
          element.focus();
        }
        
        this.deactivateVimMode();
      }
    }
  }

  window.gZenVimNavigation = new nsZenVimNavigation();
}