# -*- coding: utf-8 -*-
#
# Copyright (C) 2015 McKinsey Academy
#
# Authors:
#          Jonathan Piacenti <jonathan@opencraft.com>
#
# This software's license gives you freedom; you can copy, convey,
# propagate, redistribute and/or modify this program under the terms of
# the GNU Affero General Public License (AGPL) as published by the Free
# Software Foundation (FSF), either version 3 of the License, or (at your
# option) any later version of the AGPL published by the FSF.
#
# This program is distributed in the hope that it will be useful, but
# WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU Affero
# General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program in a file in the toplevel directory called
# "AGPLv3".  If not, see <http://www.gnu.org/licenses/>.
#

from unittest.mock import patch

from selenium.webdriver.support.wait import WebDriverWait
from tests.integration.workbench_selenium import SeleniumBaseTest


# Default names for inputs for polls/surveys
DEFAULT_SURVEY_NAMES = ('enjoy', 'recommend', 'learn')
DEFAULT_POLL_NAMES = ('choice',)


class PollBaseTest(SeleniumBaseTest):
    default_css_selector = 'div.poll-block'
    module_name = __name__

    def setUp(self):
        super(PollBaseTest, self).setUp()
        self.translation_merge_patch = patch('django.utils.translation.trans_real.DjangoTranslation.merge')
        self.translation_merge_patch.start()

    def get_submit(self):
        return self.browser.find_element_by_css_selector('input[name="poll-submit"]')

    def make_selections(self, names):
        """
        Selects the first option for each named input.
        """
        for name in names:
            self.browser.find_element_by_css_selector('input[name="%s"]' % name).click()

    @staticmethod
    def submission_count_text(count_el):
        """Read .poll-current-count even when its parent is display:none (Selenium .text is empty)."""
        return (count_el.get_attribute('textContent') or '').strip()

    def wait_for_vote_response(self, previous_count):
        """Wait until onSubmit updates .poll-current-count after a vote AJAX."""
        count_el = self.browser.find_element_by_css_selector('.poll-current-count')
        WebDriverWait(self.browser, self.timeout).until(
            lambda _: self.submission_count_text(count_el) != previous_count
        )

    def do_submit(self, names):
        """
        Do selection and submit.
        """
        self.make_selections(names)
        count_el = self.browser.find_element_by_css_selector('.poll-current-count')
        previous_count = self.submission_count_text(count_el)
        self.get_submit().click()
        self.wait_for_vote_response(previous_count)

    def tearDown(self):
        super(PollBaseTest, self).tearDown()
        self.translation_merge_patch.stop()
