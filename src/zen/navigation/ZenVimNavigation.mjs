// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

{
  class nsZenVimNavigation extends nsZenDOMOperatedFeature {
    #isVimModeActive = false;
    #currentIndex = 0;
    #navigableElements = [];
    #activationTimer = null;

    init() {
      // Listen for CMD+T (new tab) to activate vim mode
      document.addEventListener('keydown', this.onKeyDown.bind(this));
      
      // Listen for tab switching events to deactivate vim mode
      window.addEventListener('TabSelect', this.deactivateVimMode.bind(this));
      
      // Listen for clicks to deactivate vim mode
      document.addEventListener('click', this.deactivateVimMode.bind(this));
      
      // Listen for escape key to deactivate vim mode
      document.addEventListener('keydown', this.onEscapeKey.bind(this));
    }

    onKeyDown(event) {
      // Check if CMD+T (or Ctrl+T on non-Mac) is pressed
      const isCmdT = (event.key === 't' || event.key === 'T') && 
                     ((event.metaKey && !event.ctrlKey) || // Mac CMD+T
                      (!event.metaKey && event.ctrlKey));  // Windows/Linux Ctrl+T

      if (isCmdT && !this.#isVimModeActive) {
        // Clear any existing timer
        if (this.#activationTimer) {
          clearTimeout(this.#activationTimer);
        }
        
        // Delay activation to allow new tab to be created first
        this.#activationTimer = setTimeout(() => {
          this.activateVimMode();
        }, 200);
      }
    }

    onEscapeKey(event) {
      if (event.key === 'Escape' && this.#isVimModeActive) {
        this.deactivateVimMode();
      } else if (event.key === 'Enter' && this.#isVimModeActive) {
        event.preventDefault();
        this.activateCurrentElement();
      }
    }

    activateVimMode() {
      console.log('Zen Vim Navigation: Activating vim mode');
      this.#isVimModeActive = true;
      this.#currentIndex = 0;
      this.updateNavigableElements();
      this.showVimModeIndicator();
      this.highlightCurrentElement();
    }

    deactivateVimMode() {
      if (this.#isVimModeActive) {
        console.log('Zen Vim Navigation: Deactivating vim mode');
        this.#isVimModeActive = false;
        this.clearHighlights();
        this.hideVimModeIndicator();
        this.#navigableElements = [];
        this.#currentIndex = 0;
        
        if (this.#activationTimer) {
          clearTimeout(this.#activationTimer);
          this.#activationTimer = null;
        }
      }
    }

    updateNavigableElements() {
      // Find all focusable/clickable elements in the current view
      this.#navigableElements = [];

      // Get current tab content or start page elements
      const currentBrowser = gBrowser.selectedBrowser;
      if (currentBrowser && currentBrowser.contentDocument) {
        const doc = currentBrowser.contentDocument;
        
        // Find common navigable elements
        const selectors = [
          'a[href]:not([hidden])',
          'button:not([disabled]):not([hidden])',
          'input:not([disabled]):not([hidden])',
          'select:not([disabled]):not([hidden])',
          'textarea:not([disabled]):not([hidden])',
          '[tabindex]:not([tabindex="-1"]):not([hidden])',
          '.newtab-cell', // Firefox new tab page elements
          '.top-site-outer', // Firefox top sites
          '.search-wrapper', // Search boxes
          '.search-handoff-button', // New tab search button
        ];

        for (const selector of selectors) {
          try {
            const elements = doc.querySelectorAll(selector);
            for (const el of elements) {
              // Check if element is visible
              const rect = el.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                this.#navigableElements.push(el);
              }
            }
          } catch (e) {
            // Ignore selector errors
            console.warn('Zen Vim Navigation: Error with selector', selector, e);
          }
        }
      }

      // Also include browser UI elements like tabs
      const tabElements = document.querySelectorAll('.tabbrowser-tab:not([hidden])');
      this.#navigableElements.push(...Array.from(tabElements));

      // Include other UI elements like toolbar buttons
      const toolbarButtons = document.querySelectorAll('toolbarbutton:not([hidden]):not([disabled])');
      this.#navigableElements.push(...Array.from(toolbarButtons));

      // Include URL bar
      const urlBar = document.getElementById('urlbar-input');
      if (urlBar) {
        this.#navigableElements.push(urlBar);
      }

      // Remove duplicates and filter valid elements
      this.#navigableElements = [...new Set(this.#navigableElements)].filter(el => {
        try {
          return el && el.getBoundingClientRect && el.getBoundingClientRect().width > 0;
        } catch (e) {
          return false;
        }
      });

      this.sortElementsByPosition();
      console.log('Zen Vim Navigation: Found', this.#navigableElements.length, 'navigable elements');
    }

    sortElementsByPosition() {
      this.#navigableElements.sort((a, b) => {
        try {
          const rectA = a.getBoundingClientRect();
          const rectB = b.getBoundingClientRect();
          
          // Sort by vertical position first, then horizontal
          if (Math.abs(rectA.top - rectB.top) > 10) {
            return rectA.top - rectB.top;
          }
          return rectA.left - rectB.left;
        } catch (e) {
          return 0;
        }
      });
    }

    navigateUp() {
      if (!this.#isVimModeActive || this.#navigableElements.length === 0) {
        return;
      }

      console.log('Zen Vim Navigation: Navigating up');
      this.clearHighlights();
      this.#currentIndex = Math.max(0, this.#currentIndex - 1);
      this.highlightCurrentElement();
    }

    navigateDown() {
      if (!this.#isVimModeActive || this.#navigableElements.length === 0) {
        return;
      }

      console.log('Zen Vim Navigation: Navigating down');
      this.clearHighlights();
      this.#currentIndex = Math.min(this.#navigableElements.length - 1, this.#currentIndex + 1);
      this.highlightCurrentElement();
    }

    highlightCurrentElement() {
      if (this.#currentIndex >= 0 && this.#currentIndex < this.#navigableElements.length) {
        const element = this.#navigableElements[this.#currentIndex];
        this.addHighlight(element);
        
        // Scroll element into view if needed
        try {
          element.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'nearest', 
            inline: 'nearest' 
          });
        } catch (e) {
          console.warn('Zen Vim Navigation: Could not scroll element into view', e);
        }
      }
    }

    addHighlight(element) {
      try {
        element.style.outline = '3px solid #0078d4';
        element.style.outlineOffset = '2px';
        element.style.boxShadow = '0 0 10px rgba(0, 120, 212, 0.5)';
        element.setAttribute('zen-vim-highlighted', 'true');
      } catch (e) {
        console.warn('Zen Vim Navigation: Could not add highlight', e);
      }
    }

    clearHighlights() {
      const highlighted = document.querySelectorAll('[zen-vim-highlighted]');
      highlighted.forEach(el => {
        try {
          el.style.outline = '';
          el.style.outlineOffset = '';
          el.style.boxShadow = '';
          el.removeAttribute('zen-vim-highlighted');
        } catch (e) {
          // Ignore errors when clearing highlights
        }
      });

      // Also clear highlights in content documents
      try {
        const currentBrowser = gBrowser.selectedBrowser;
        if (currentBrowser && currentBrowser.contentDocument) {
          const contentHighlighted = currentBrowser.contentDocument.querySelectorAll('[zen-vim-highlighted]');
          contentHighlighted.forEach(el => {
            try {
              el.style.outline = '';
              el.style.outlineOffset = '';
              el.style.boxShadow = '';
              el.removeAttribute('zen-vim-highlighted');
            } catch (e) {
              // Ignore errors
            }
          });
        }
      } catch (e) {
        console.warn('Zen Vim Navigation: Error clearing content highlights', e);
      }
    }

    showVimModeIndicator() {
      // Create a visual indicator that vim mode is active
      let indicator = document.getElementById('zen-vim-mode-indicator');
      if (!indicator) {
        indicator = document.createElement('div');
        indicator.id = 'zen-vim-mode-indicator';
        indicator.textContent = 'VIM MODE';
        indicator.style.cssText = `
          position: fixed;
          top: 10px;
          right: 10px;
          background: #0078d4;
          color: white;
          padding: 8px 12px;
          border-radius: 4px;
          font-family: monospace;
          font-size: 12px;
          font-weight: bold;
          z-index: 10000;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
        `;
        document.body.appendChild(indicator);
      }
      indicator.style.display = 'block';
    }

    hideVimModeIndicator() {
      const indicator = document.getElementById('zen-vim-mode-indicator');
      if (indicator) {
        indicator.style.display = 'none';
      }
    }

    // Method to activate the currently highlighted element
    activateCurrentElement() {
      if (this.#currentIndex >= 0 && this.#currentIndex < this.#navigableElements.length) {
        const element = this.#navigableElements[this.#currentIndex];
        
        console.log('Zen Vim Navigation: Activating element', element);
        
        try {
          // Simulate a click or activation
          if (element.click) {
            element.click();
          } else if (element.focus) {
            element.focus();
          }
        } catch (e) {
          console.warn('Zen Vim Navigation: Could not activate element', e);
        }
        
        this.deactivateVimMode();
      }
    }
  }

  window.gZenVimNavigation = new nsZenVimNavigation();
}