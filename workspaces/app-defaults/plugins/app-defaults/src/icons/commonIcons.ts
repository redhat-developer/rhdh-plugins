/*
 * Copyright Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import type { IconElement } from '@backstage/frontend-plugin-api';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import BookmarksOutlinedIcon from '@mui/icons-material/BookmarksOutlined';
import BugReportOutlinedIcon from '@mui/icons-material/BugReportOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import CloudOutlinedIcon from '@mui/icons-material/CloudOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import ExtensionOutlinedIcon from '@mui/icons-material/ExtensionOutlined';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import GppGoodOutlinedIcon from '@mui/icons-material/GppGoodOutlined';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import InsertChartOutlinedIcon from '@mui/icons-material/InsertChartOutlined';
import LayersIcon from '@mui/icons-material/Layers';
import ListIcon from '@mui/icons-material/List';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PeopleIcon from '@mui/icons-material/People';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import StarIcon from '@mui/icons-material/Star';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import SupportIcon from '@mui/icons-material/Support';
import TextsmsOutlinedIcon from '@mui/icons-material/TextsmsOutlined';
import WavingHandOutlinedIcon from '@mui/icons-material/WavingHandOutlined';
import { createElement, type ElementType } from 'react';

import { DeveloperHubIcon } from './DeveloperHub';

/**
 * RHDH common system-icon IDs. Keep these stable — sidebar items, menu YAML,
 * global-header config `icon` strings, and NFS `config.icon` strings resolve
 * icons by these keys.
 *
 * Matches the legacy catalog in rhdh `packages/app/.../CommonIcons.tsx`, plus
 * header config ids formerly registered only on `globalHeaderModule`
 * (`article`, `bugReport`, `dashboard`, `forum`, `quiz`).
 *
 * Values are `IconElement`s rather than components, as required by
 * `IconBundleBlueprint` since Backstage 1.57. `fontSize="inherit"` preserves
 * the sizing behavior of the deprecated component form.
 */
export const commonIcons: Record<string, IconElement> = {
  home: icon(HomeOutlinedIcon),
  group: icon(PeopleIcon),
  category: icon(CategoryOutlinedIcon),
  extension: icon(ExtensionOutlinedIcon),
  school: icon(SchoolOutlinedIcon),
  add: icon(AddCircleOutlineIcon),
  list: icon(ListIcon),
  layers: icon(LayersIcon),
  star: icon(StarIcon),
  favorite: icon(FavoriteIcon),
  bookmarks: icon(BookmarksOutlinedIcon),
  queryStats: icon(QueryStatsOutlinedIcon),
  chart: icon(InsertChartOutlinedIcon),
  business: icon(BusinessOutlinedIcon),
  storefront: icon(StorefrontOutlinedIcon),
  folder: icon(FolderOpenOutlinedIcon),
  cloud: icon(CloudOutlinedIcon),
  monitor: icon(MonitorHeartOutlinedIcon),
  feedback: icon(TextsmsOutlinedIcon),
  validate: icon(RuleOutlinedIcon),
  security: icon(GppGoodOutlinedIcon),
  help: icon(HelpOutlineIcon),
  support: icon(SupportIcon),
  quickstart: icon(WavingHandOutlinedIcon),
  notifications: icon(NotificationsOutlinedIcon),
  manageAccounts: icon(ManageAccountsOutlinedIcon),
  logout: icon(LogoutOutlinedIcon),
  developerHub: icon(DeveloperHubIcon),
  account: icon(AccountCircleOutlinedIcon),
  admin: icon(GppMaybeOutlinedIcon),
  /** Global-header / config-driven menu & toolbar icon ids. */
  article: icon(ArticleOutlinedIcon),
  bugReport: icon(BugReportOutlinedIcon),
  dashboard: icon(DashboardOutlinedIcon),
  forum: icon(ForumOutlinedIcon),
  quiz: icon(QuizOutlinedIcon),
};

function icon(Component: ElementType): IconElement {
  return createElement(Component, { fontSize: 'inherit' });
}
