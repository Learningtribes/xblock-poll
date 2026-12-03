/* JavaScript utils for both LMS and Studio poll. */

var PollCommonUtil = {
    init: function (Handlebars) {
        // Tip textjs catalogs attach gettext/ngettext to PollXBlockI18N, not window.
        function pollGettext(str) {
            if (window.PollXBlockI18N && typeof window.PollXBlockI18N.gettext === 'function') {
                return window.PollXBlockI18N.gettext(str);
            }
            return gettext(str);
        }

        function pollNgettext(singular, plural, count) {
            if (window.PollXBlockI18N && typeof window.PollXBlockI18N.ngettext === 'function') {
                return window.PollXBlockI18N.ngettext(singular, plural, count);
            }
            return ngettext(singular, plural, count);
        }

        // Make gettext available in Handlebars templates
        Handlebars.registerHelper('gettext', function (str) {
            return pollGettext(str);
        });

        // Make ngettext available in Handlebars templates
        Handlebars.registerHelper('ngettext', function (singular, plural, count) {
            return pollNgettext(singular, plural, count);
        });

        // Add helper for interpolating values into strings in Handlebars templates
        Handlebars.registerHelper('interpolate', function (formatString, parameters) {
            parameters = parameters.hash;
            return formatString.replace(/{\w+}/g,
                function (parameter) {
                    var parameterName = parameter.slice(1, -1);
                    return String(parameters[parameterName]);
                });
        });

        // Add helper for equality check
        Handlebars.registerHelper('if_eq', function (a, b, opts) {
            if(a == b)
                return opts.fn(this);
            else
                return opts.inverse(this);
        });
    }
};
