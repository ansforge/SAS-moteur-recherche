(function (Drupal, once) {
  "use strict";
  Drupal.behaviors.customEulerianTitle = {
    attach: function (context) {
      once('custom-eulerian-title', '[data-title="true"]', context).forEach(function (element) {
        const pageTitle = document.title;
        let actionLabel = element.getAttribute('data-eulerian-actionlabel');
        
        actionLabel = actionLabel ? actionLabel + ',' + pageTitle : pageTitle;

        element.setAttribute('data-eulerian-actionlabel', actionLabel);
      });
    }
  };
})(Drupal, once);
