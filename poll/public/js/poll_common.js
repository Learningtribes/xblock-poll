/* JavaScript utils for both LMS and Studio poll. */

var PollCommonUtil = {
    // Tip textjs catalogs attach gettext to PollXBlockI18N, not window.
    // Prefer the tip catalog when it has the key; otherwise use platform gettext.
    gettext: function (str) {
        var catalog = window.PollXBlockI18N && window.PollXBlockI18N.django &&
            window.PollXBlockI18N.django.catalog;
        if (catalog && typeof catalog[str] !== 'undefined' &&
                typeof window.PollXBlockI18N.gettext === 'function') {
            return window.PollXBlockI18N.gettext(str);
        }
        if (typeof gettext === 'function') {
            return gettext(str);
        }
        return str;
    },

    ngettext: function (singular, plural, count) {
        var catalog = window.PollXBlockI18N && window.PollXBlockI18N.django &&
            window.PollXBlockI18N.django.catalog;
        if (catalog && typeof catalog[singular] !== 'undefined' &&
                typeof window.PollXBlockI18N.ngettext === 'function') {
            return window.PollXBlockI18N.ngettext(singular, plural, count);
        }
        if (typeof ngettext === 'function') {
            return ngettext(singular, plural, count);
        }
        return (count == 1) ? singular : plural;
    },

    init: function (Handlebars) {
        // Make gettext available in Handlebars templates
        Handlebars.registerHelper('gettext', function (str) {
            return PollCommonUtil.gettext(str);
        });

        // Make ngettext available in Handlebars templates
        Handlebars.registerHelper('ngettext', function (singular, plural, count) {
            return PollCommonUtil.ngettext(singular, plural, count);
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
