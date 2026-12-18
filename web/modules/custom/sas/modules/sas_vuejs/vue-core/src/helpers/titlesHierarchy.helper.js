const titleTags = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'];

/**
 * Finds the closest parents to create the hierarchy
 * @param {Element} el
 * @returns {string}
 */
function findClosestTitle(el) {
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    const siblingTitles = Array.from(parent.children).filter((child) => titleTags.includes(child.tagName));
    if (siblingTitles.length > 0) {
      return siblingTitles.map((title) => title.textContent.trim()).join(' › ');
    }
  }

  return '';
}

/**
 * returns the title hierarchy of a given element
 * @param {Element} element
 * @returns {String}
 */
export function getTitlesHierarchyStringFromElement(element) {
  // Retourner le titre trouvé ou une chaîne vide
  return findClosestTitle(element);
}
