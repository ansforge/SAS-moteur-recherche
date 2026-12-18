/**
 * Traverses up the element hierarchy and find the first parent with the given class
 *
 * @param {object} _
 * @param {HTMLElement} _.element
 * @param {string} _.className
 * @param {number} _.threshold
 */
export const getElementWithClassInHierarchy = ({ element, className, threshold = 0 }) => {
  // Traverse up the DOM tree until the root (body or html) is reached
  while (element && element !== document.body && element !== document.documentElement) {
    if (element.classList.contains(className)) {
      return element;
    }
    element = element.parentElement;
  }
  return null;
};
