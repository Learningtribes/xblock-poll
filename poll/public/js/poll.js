/* Javascript for PollBlock. */

function PollUtil (runtime, element, pollType) {
    var self = this;
    var exportStatus = {};

    this.init = function() {
        // Initialization function used for both Poll Types
        this.voteUrl = runtime.handlerUrl(element, 'vote');
        this.tallyURL = runtime.handlerUrl(element, 'get_results');
        this.csv_url= runtime.handlerUrl(element, 'csv_export');
        this.votedUrl = runtime.handlerUrl(element, 'student_voted');
        this.submit = $('input.input-main[name="poll-submit"]', element);
        this.answers = $('input[type=radio], input[type=checkbox][name="choice"]', element);
        this.errorMessage = $('.error-message', element);

        PollCommonUtil.init(Handlebars);

        this.resultsTemplate = Handlebars.compile($("." + pollType + "-results-template", element).html());

        this.viewResultsButton = $('.view-results-button', element);
        this.viewResultsButton.on('click', this.getResults);

        this.exportResultsButton = $('.export-results-button', element);
        this.exportResultsButton.on('click', this.exportCsv);

        this.downloadResultsButton = $('.download-results-button', element);
        this.downloadResultsButton.on('click', this.downloadCsv);

        return this.shouldDisplayResults();
    };

    this.canVote = function () {
        return $('div.poll-block', element).attr('data-can-vote') === '1';
    };

    this.disableAllInputs = function () {
        // Survey options use display:none radios with custom label UI; prop()
        // plus aria-disabled keeps both native and themed controls inert.
        $('input[type=radio], input[type=checkbox]', element).prop('disabled', true);
        self.disableSubmit();
        $('.survey-option', element).attr('aria-disabled', 'true');
    };

    this.pollInit = function(){
        // Initialization function for PollBlocks.
        self.submit.on('click', function () {
            // Disable the submit button to avoid multiple clicks
            self.disableSubmit();

            const choice = Array.from(element.querySelectorAll('input[name="choice"]:checked')).map((el) => el.value)
            $.ajax({
                type: "POST",
                url: self.voteUrl,
                data: JSON.stringify({choice}),
                success: self.onSubmit
            });
        });
        if (!self.canVote()) {
            self.disableAllInputs();
            return;
        }
        // If the user has refreshed the page, they may still have an answer
        // selected and the submit button should be enabled.
        if (!$('input[name="choice"]:checked', element).val()) {
            $('input[name="choice"]', element).on("change", self.enableSubmit);
        } else {
            self.enableSubmit();
        }
    };

    this.surveyInit = function () {
        // Initialization function for Survey Blocks
        if (!self.canVote()) {
            self.disableAllInputs();
            return;
        }
        self.answers.on("change", self.verifyAll);
        self.submit.on('click', function () {
            // Disable the submit button to avoid multiple clicks
            self.disableSubmit();
            $.ajax({
                type: "POST",
                url: self.voteUrl,
                data: JSON.stringify(self.surveyChoices()),
                success: self.onSubmit
            })
        });
        // If the user has refreshed the page, they may still have an answer
        // selected and the submit button should be enabled.
        self.verifyAll();
    };

    this.shouldDisplayResults = function() {
        return $.ajax({
            // Semantically, this would be better as GET, but we can use helper
            // functions with POST.
            type: "POST",
            url: self.votedUrl,
            data: JSON.stringify({})
        });
    };

    this.surveyChoices = function () {
        // Grabs all selections for survey answers, and returns a mapping for them.
        var choices = {};
        self.answers.each(function(index, el) {
            el = $(el);
            choices[el.prop('name')] = $(self.checkedElement(el), element).val();
        });
        return choices;
    };

    this.checkedElement = function (el) {
        // Given the DOM element of a radio, get the selector for the checked element
        // with the same name.
        return "input[name='" + el.prop('name') + "']:checked"
    };

    this.verifyAll = function () {
        // Verify that all questions have an answer selected.
        var doEnable = true;
        self.answers.each(function (index, el) {
            if (! $(self.checkedElement($(el)), element).length) {
                doEnable = false;
                return false
            }
        });
        if (doEnable){
            self.enableSubmit();
        }
    };

    this.ensureViewResultsButton = function () {
        // Public learners only get View results after voting; inject if missing.
        var $wrapper = $('.view-results-button-wrapper', element);
        if (!$wrapper.length) {
            $wrapper = $('<div class="view-results-button-wrapper"></div>');
            $('<button type="button" class="view-results-button"></button>')
                .text(PollCommonUtil.gettext('View results'))
                .appendTo($wrapper);
            $('.poll-results-panel', element).after($wrapper);
            self.viewResultsButton = $('.view-results-button', element);
            self.viewResultsButton.on('click', self.getResults);
        }
        return $wrapper;
    };

    this.onSubmit = function (data) {
        // Fetch the results from the server and render them.
        if (!data['success']) {
            // Rejected votes never open results; only lock the form when the server says can_vote is false.
            alert((data['errors'] || []).join('\n'));
            if (data['can_vote'] === false) {
                $('div.poll-block', element).attr('data-can-vote', '');
                self.disableAllInputs();
            } else {
                self.submit.removeAttr('disabled');
            }
            return;
        }
        var can_vote = data['can_vote'];
        $('.poll-current-count', element).text(data['submissions_count']);
        if (data['max_submissions'] != null) {
            $('.poll-max-submissions', element).text(data['max_submissions']);
        }
        if (data['max_submissions'] > 1) {
            $('.poll-submissions-count', element).show();
        }
        // Exhausted learners must not regain editable inputs after Hide results.
        if (can_vote === false) {
            $('div.poll-block', element).attr('data-can-vote', '');
            self.disableAllInputs();
        }
        if ($('div.poll-block', element).data('private')) {
            // User may be changing their vote; show instructor feedback when present.
            $('.poll-feedback-container', element).removeClass('poll-hidden');
            if (can_vote) {
                self.enableSubmit();
            }
            return;
        }
        // Public: one submission, then results; View/Hide toggle afterwards.
        self.ensureViewResultsButton();
        self.getResults();
    };

    function getStatus() {
        $.ajax({
            type: 'POST',
            url: runtime.handlerUrl(element, 'get_export_status'),
            data: '{}',
            success: updateStatus,
            dataType: 'json'
        });
    }

    function updateStatus(newStatus) {
        var statusChanged = ! _.isEqual(newStatus, exportStatus);
        exportStatus = newStatus;
        if (exportStatus.export_pending) {
            // Keep polling for status updates when an export is running.
            setTimeout(getStatus, 1000);
        }
        if (statusChanged) {
            if (newStatus.last_export_result.error) {
                self.errorMessage.text(newStatus.last_export_result.error);
                self.errorMessage.show();
            } else {
                self.downloadResultsButton.attr('disabled', false);
                self.errorMessage.hide()
            }
        }
    }

    this.exportCsv = function() {
        $.ajax({
            type: "POST",
            url: self.csv_url,
            data: JSON.stringify({}),
            success: updateStatus
        });
    };
    this.downloadCsv = function() {
        window.location = exportStatus.download_url;
    };

    this.hideResults = function () {
        // Restore the question form without a full page refresh.
        $('.poll-results-panel', element).addClass('poll-hidden').empty();
        $('.poll-block-form-wrapper', element).show();
        self.ensureViewResultsButton().show();
        self.submit.removeClass('poll-hidden');
        self.viewResultsButton.focus();
    };

    this.getResults = function () {
        // Load aggregate results only when the server authorizes this user.
        // Keep the form in the DOM so "Hide results" can restore it.
        function adjustGaugeBackground() {
            // Adjust the height of the grey background of the the percentage gauges.  This
            // couldn't be achieved with CSS.
            $('ul.poll-results > li', element).each(function() {
                var height = 0, width;
                $(this).children().each(function() {
                    height = Math.max(height, $(this).height());
                });
                width = $('.percentage-gauge-container', this).width();
                $('.percentage-gauge-background', this).height(height).width(width);
            });
        }
        function whenImagesLoaded(callback) {
            // Wait for all images to be loaded, then call callback.
            var missingImages = 1;
            $('img', element).each(function() {
                if ($(this).height() == 0) {
                    missingImages++;
                    $(this).load(function() {
                        if (--missingImages == 0) callback();
                    });
                }
            });
            if (--missingImages == 0) callback();
        }
        $.ajax({
            // Semantically, this would be better as GET, but we can use helper
            // functions with POST.
            type: "POST",
            url: self.tallyURL,
            data: JSON.stringify({}),
            success: function (data) {
                if (data.authorized === false) {
                    return;
                }
                var $panel = $('.poll-results-panel', element);
                $panel.html(self.resultsTemplate(data)).removeClass('poll-hidden');
                $('.poll-block-form-wrapper', element).hide();
                $('.view-results-button-wrapper', element).hide();
                self.submit.addClass('poll-hidden');
                $('.hide-results-button', element).on('click', self.hideResults);
                $('.poll-results-wrapper', element).focus();
                whenImagesLoaded(adjustGaugeBackground);
            }
        });
    };

    this.disableSubmit = function() {
        // Disable the submit button.
        self.submit.attr("disabled", true);
    }

    this.enableSubmit = function () {
        // Enable the submit button.
        self.submit.removeAttr("disabled");
        self.answers.off("change");
    };

    var init_map = {'poll': self.pollInit, 'survey': self.surveyInit};
    this.init().done(function(data) {
        // If the submit button doesn't exist, the user has already
        // selected a choice. Render results instead of initializing machinery.
        if (data['voted'] && ! data['private_results']) {
            self.onSubmit({'success': true, 'can_vote': false});
            $('.poll-block-form-wrapper', element).hide();
            self.submit.addClass('poll-hidden');
        }
        else {
            $('.poll-block-form-wrapper', element).show();
            self.submit.removeClass('poll-hidden');
            var max_submissions = parseInt($('.poll-max-submissions', element).text());
            var current_count = parseInt($('.poll-current-count', element).text());
            if (max_submissions > 1 && current_count > 0) {
                $('.poll-submissions-count', element).show();
            }
        }
    }).always(function(){
        init_map[pollType]();
    });
}

function PollBlock(runtime, element) {
    new PollUtil(runtime, element, 'poll');
}

function SurveyBlock(runtime, element) {
    new PollUtil(runtime, element, 'survey');
}
