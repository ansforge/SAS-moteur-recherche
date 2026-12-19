(function ($, Drupal) {
  'use strict';
  Drupal.behaviors.cmpPopinOpener = {
    attach: function () {
      $('.cmp-popin-opener').each(function() {
        $(this).attr('role', 'button');
        $(this).attr('tabindex', 0);

        $(this).on('click keydown', function(e) {
          if (
            e.type === 'click'
            || (e.type === 'keydown' && (e.keyCode === 13 || e.keyCode === 32))
          ) {
            window.orejime.prompt();
          }
        });
      });
    }
  };
})(jQuery, Drupal);

