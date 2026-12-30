/** Whether the browser shows the focus on the element; where it cannot tell, any focus counts. */
function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    // an older jsdom rejects the selector
    return element === element.ownerDocument.activeElement;
  }
}

export { isFocusVisible };
