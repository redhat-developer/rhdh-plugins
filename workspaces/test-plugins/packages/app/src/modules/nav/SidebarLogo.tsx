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

import {
  Link,
  sidebarConfig,
  useSidebarOpenState,
} from '@backstage/core-components';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export const SidebarLogo = () => {
  const { isOpen } = useSidebarOpenState();
  const drawerWidth = isOpen
    ? sidebarConfig.drawerWidthOpen
    : sidebarConfig.drawerWidthClosed;

  return (
    <Box
      sx={{
        width: drawerWidth,
        height: 3 * sidebarConfig.logoHeight,
        display: 'flex',
        flexFlow: 'row nowrap',
        alignItems: 'center',
        mb: '-14px',
      }}
    >
      <Link
        to="/"
        underline="none"
        style={{
          width: drawerWidth,
          marginLeft: 24,
        }}
      >
        <Typography
          variant="h6"
          noWrap
          // Sidebar uses navigation palette, not page textPrimary (fails contrast in dark).
          sx={{ color: 'navigation.color' }}
        >
          {isOpen ? 'Test Plugins' : 'TP'}
        </Typography>
      </Link>
    </Box>
  );
};
