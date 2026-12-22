# -*- coding: utf-8 -*-
#
# Copyright (C) 2014-2015 edX
#
# Vendored from xblock-utils/xblockutils/base_test.py for integration tests.
# Upstream utilities now live in XBlock (xblock.utils); test helpers are not
# shipped in the XBlock wheel, so this copy removes the xblock-utils dependency.
#
# This software's license gives you freedom; you can copy, convey,
# propagate, redistribute and/or modify this program under the terms of
# the GNU Affero General Public License (AGPL) as published by the Free
# Software Foundation (FSF), either version 3 of the License, or (at your
# option) any later version of the AGPL published by the FSF.

"""Base classes for Selenium-based integration tests against the XBlock workbench."""

import time

from selenium.webdriver.support.ui import WebDriverWait
from workbench.runtime import WorkbenchRuntime
from workbench.scenarios import SCENARIOS, add_xml_scenario, remove_scenario
from workbench.test.selenium_test import SeleniumTest
from xblock.utils.resources import ResourceLoader


class SeleniumXBlockTest(SeleniumTest):
    """Workbench + Selenium harness for XBlock integration tests."""

    timeout = 10

    def setUp(self):
        super().setUp()
        import workbench.urls  # pylint: disable=unused-import,import-outside-toplevel
        SCENARIOS.clear()
        import workbench.views  # pylint: disable=import-outside-toplevel
        workbench.views.handler.csrf_exempt = True

    def wait_until_visible(self, elem):
        wait = WebDriverWait(elem, self.timeout)
        wait.until(lambda e: e.is_displayed(), f"{elem.text} should be visible")

    def wait_until_hidden(self, elem):
        wait = WebDriverWait(elem, self.timeout)
        wait.until(lambda e: not e.is_displayed(), f"{elem.text} should be hidden")

    def wait_until_disabled(self, elem):
        wait = WebDriverWait(elem, self.timeout)
        wait.until(lambda e: not e.is_enabled(), f"{elem.text} should be disabled")

    def wait_until_clickable(self, elem):
        wait = WebDriverWait(elem, self.timeout)
        wait.until(
            lambda e: e.is_displayed() and e.is_enabled(),
            f"{elem.text} should be clickable",
        )

    def wait_until_text_in(self, text, elem):
        wait = WebDriverWait(elem, self.timeout)
        wait.until(lambda e: text in e.text, f"{text} should be in {elem.text}")

    def wait_until_html_in(self, html, elem):
        wait = WebDriverWait(elem, self.timeout)
        wait.until(
            lambda e: html in e.get_attribute('innerHTML'),
            f"{html} should be in {elem.get_attribute('innerHTML')}",
        )

    def wait_until_exists(self, selector):
        wait = WebDriverWait(self.browser, self.timeout)
        wait.until(
            lambda driver: driver.find_element_by_css_selector(selector),
            f"Selector '{selector}' should exist.",
        )

    @staticmethod
    def set_scenario_xml(xml):
        SCENARIOS.clear()
        add_xml_scenario("test", "Test Scenario", xml)

    def go_to_view(self, view_name='student_view', student_id="student_1"):
        url = self.live_server_url + '/scenario/test/{}/'.format(view_name)
        if student_id:
            url += '?student={}'.format(student_id)
        self.browser.get(url)
        return self.browser.find_element_by_css_selector(
            '.workbench .preview > div.xblock-v1:first-child'
        )

    def load_root_xblock(self, student_id="student_1"):
        dom_node = self.browser.find_element_by_css_selector(
            '.workbench .preview > div.xblock-v1:first-child'
        )
        usage_id = dom_node.get_attribute('data-usage')
        runtime = WorkbenchRuntime(student_id)
        return runtime.get_block(usage_id)


class SeleniumBaseTest(SeleniumXBlockTest):
    """
    Loads XML scenarios from a module-relative directory for workbench navigation tests.
    """

    module_name = None
    default_css_selector = None
    relative_scenario_path = 'xml'

    @property
    def _module_name(self):
        if self.module_name is None:
            raise NotImplementedError("Overwrite cls.module_name in your derived class.")
        return self.module_name

    @property
    def _default_css_selector(self):
        if self.default_css_selector is None:
            raise NotImplementedError("Overwrite cls.default_css_selector in your derived class.")
        return self.default_css_selector

    def setUp(self):
        super().setUp()
        loader = ResourceLoader(self._module_name)
        scenarios_list = loader.load_scenarios_from_path(
            self.relative_scenario_path, include_identifier=True
        )
        for identifier, title, xml in scenarios_list:
            add_xml_scenario(identifier, title, xml)
            self.addCleanup(remove_scenario, identifier)

        self.browser.get(self.live_server_url)
        header1 = self.browser.find_element_by_css_selector('h1')
        self.assertEqual(header1.text, 'XBlock scenarios')

    def go_to_page(self, page_name, css_selector=None, view_name=None):
        if css_selector is None:
            css_selector = self._default_css_selector

        self.browser.get(self.live_server_url)
        target_url = self.browser.find_element_by_link_text(page_name).get_attribute('href')
        if view_name:
            target_url += '{}/'.format(view_name)
        self.browser.get(target_url)
        time.sleep(1)
        block = self.browser.find_element_by_css_selector(css_selector)
        return block
