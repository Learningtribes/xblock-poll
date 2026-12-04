
            (function(global){
                var PollXBlockI18N = {
                  init: function() {
                    
'use strict';
{
  const globals = this;
  const django = globals.django || (globals.django = {});

  
  django.pluralidx = function(n) {
    const v = 0;
    if (typeof v === 'boolean') {
      return v ? 1 : 0;
    } else {
      return v;
    }
  };
  

  /* gettext library */

  django.catalog = django.catalog || {};
  
  const newcatalog = {
    "Delete": "\u5220\u9664",
    "Feedback": "\u53cd\u9988",
    "Hide results": "\u9690\u85cf\u7ed3\u679c",
    "Image URL": "\u56fe\u7247 URL",
    "Image alternative text": "\u56fe\u7247\u66ff\u4ee3\u6587\u5b57",
    "Poll": "\u6295\u7968",
    "Results": "\u7ed3\u679c",
    "Results gathered from {total} respondent.": [
      "\u4ece {total} \u4f4d\u53d7\u8bbf\u8005\u6536\u96c6\u5230\u7684\u7ed3\u679c\u3002"
    ],
    "Survey": "\u8c03\u67e5",
    "This must have an image URL or text, and can have both.  If you add an image, you must also provide an alternative text that describes the image in a way that would allow someone to answer the poll if the image did not load.": "\u5fc5\u987b\u63d0\u4f9b\u56fe\u7247 URL \u6216\u6587\u672c\uff0c\u4e5f\u53ef\u4ee5\u4e24\u8005\u90fd\u63d0\u4f9b\u3002\u5982\u679c\u6dfb\u52a0\u56fe\u7247\uff0c\u8fd8\u5fc5\u987b\u63d0\u4f9b\u66ff\u4ee3\u6587\u5b57\uff0c\u4ee5\u4fbf\u5728\u56fe\u7247\u65e0\u6cd5\u52a0\u8f7d\u65f6\uff0c\u7528\u6237\u4e5f\u80fd\u6839\u636e\u8be5\u63cf\u8ff0\u56de\u7b54\u6295\u7968\u3002",
    "View results": "\u67e5\u770b\u7ed3\u679c",
    "You can make limited use of Markdown in answer texts, preferably only bold and italics.": "\u60a8\u53ef\u4ee5\u5728\u7b54\u6848\u6587\u672c\u4e2d\u6709\u9650\u5730\u4f7f\u7528 Markdown\uff0c\u6700\u597d\u53ea\u4f7f\u7528\u7c97\u4f53\u548c\u659c\u4f53\u3002",
    "move poll down": "\u4e0b\u79fb\u6295\u7968",
    "move poll up": "\u4e0a\u79fb\u6295\u7968"
  };
  for (const key in newcatalog) {
    django.catalog[key] = newcatalog[key];
  }
  

  if (!django.jsi18n_initialized) {
    django.gettext = function(msgid) {
      const value = django.catalog[msgid];
      if (typeof value === 'undefined') {
        return msgid;
      } else {
        return (typeof value === 'string') ? value : value[0];
      }
    };

    django.ngettext = function(singular, plural, count) {
      const value = django.catalog[singular];
      if (typeof value === 'undefined') {
        return (count == 1) ? singular : plural;
      } else {
        return value.constructor === Array ? value[django.pluralidx(count)] : value;
      }
    };

    django.gettext_noop = function(msgid) { return msgid; };

    django.pgettext = function(context, msgid) {
      let value = django.gettext(context + '\x04' + msgid);
      if (value.includes('\x04')) {
        value = msgid;
      }
      return value;
    };

    django.npgettext = function(context, singular, plural, count) {
      let value = django.ngettext(context + '\x04' + singular, context + '\x04' + plural, count);
      if (value.includes('\x04')) {
        value = django.ngettext(singular, plural, count);
      }
      return value;
    };

    django.interpolate = function(fmt, obj, named) {
      if (named) {
        return fmt.replace(/%\(\w+\)s/g, function(match){return String(obj[match.slice(2,-2)])});
      } else {
        return fmt.replace(/%s/g, function(match){return String(obj.shift())});
      }
    };


    /* formatting library */

    django.formats = {
    "DATETIME_FORMAT": "N j, Y, P",
    "DATETIME_INPUT_FORMATS": [
      "%Y-%m-%d %H:%M:%S",
      "%Y-%m-%d %H:%M:%S.%f",
      "%Y-%m-%d %H:%M",
      "%m/%d/%Y %H:%M:%S",
      "%m/%d/%Y %H:%M:%S.%f",
      "%m/%d/%Y %H:%M",
      "%m/%d/%y %H:%M:%S",
      "%m/%d/%y %H:%M:%S.%f",
      "%m/%d/%y %H:%M"
    ],
    "DATE_FORMAT": "N j, Y",
    "DATE_INPUT_FORMATS": [
      "%Y-%m-%d",
      "%m/%d/%Y",
      "%m/%d/%y",
      "%b %d %Y",
      "%b %d, %Y",
      "%d %b %Y",
      "%d %b, %Y",
      "%B %d %Y",
      "%B %d, %Y",
      "%d %B %Y",
      "%d %B, %Y"
    ],
    "DECIMAL_SEPARATOR": ".",
    "FIRST_DAY_OF_WEEK": 0,
    "MONTH_DAY_FORMAT": "F j",
    "NUMBER_GROUPING": 0,
    "SHORT_DATETIME_FORMAT": "m/d/Y P",
    "SHORT_DATE_FORMAT": "m/d/Y",
    "THOUSAND_SEPARATOR": ",",
    "TIME_FORMAT": "P",
    "TIME_INPUT_FORMATS": [
      "%H:%M:%S",
      "%H:%M:%S.%f",
      "%H:%M"
    ],
    "YEAR_MONTH_FORMAT": "F Y"
  };

    django.get_format = function(format_type) {
      const value = django.formats[format_type];
      if (typeof value === 'undefined') {
        return format_type;
      } else {
        return value;
      }
    };

    /* add to global namespace */
    globals.pluralidx = django.pluralidx;
    globals.gettext = django.gettext;
    globals.ngettext = django.ngettext;
    globals.gettext_noop = django.gettext_noop;
    globals.pgettext = django.pgettext;
    globals.npgettext = django.npgettext;
    globals.interpolate = django.interpolate;
    globals.get_format = django.get_format;

    django.jsi18n_initialized = true;
  }
};


                  }
                };
                PollXBlockI18N.init();
                global.PollXBlockI18N = PollXBlockI18N;
            }(this));
        