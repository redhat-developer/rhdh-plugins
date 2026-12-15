/*
 * Copyright The Backstage Authors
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

import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { SelectItem } from '@backstage/core-components';
import Autocomplete from '@mui/material/Autocomplete';
import Checkbox from '@mui/material/Checkbox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InputLabel from '@mui/material/InputLabel';
import TextField from '@mui/material/TextField';
import Box from '@mui/material/Box';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import Typography from '@mui/material/Typography';

export interface CustomSelectItem extends SelectItem {
  helperText?: string;
  isBadge?: boolean;
  badgeColor?: string;
  count?: number;
  displayOrder?: number;
}

export interface CustomSelectFilterProps {
  label: string;
  helper?: string;
  items: CustomSelectItem[];
  selectedItems: CustomSelectItem[];
  onChange: (event: SyntheticEvent, value: CustomSelectItem[]) => void;
}

/** Minimum open dropdown width (anchor may be narrower than option content). */
const FILTER_DROPDOWN_MIN_WIDTH = 200;

/** Matches small Checkbox + padding so counts align to the checkbox center line. */
const optionControlRowHeight = 40;

export const CustomSelectFilter = (props: CustomSelectFilterProps) => {
  const inputId = `extensions-filter-${props.label.toLowerCase().replace(/\s+/g, '-')}`;
  const rootRef = useRef<HTMLDivElement>(null);
  // Autocomplete sets the open list width from anchorEl.clientWidth only on
  // render. Re-render when the filter column resizes so the menu width stays in sync.
  const [menuWidth, setMenuWidth] = useState(0);

  useEffect(() => {
    const element = rootRef.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(entries => {
      const nextWidth = entries[0]?.contentRect.width;
      if (nextWidth) {
        setMenuWidth(nextWidth);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Box
      ref={rootRef}
      sx={{
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <InputLabel
        htmlFor={inputId}
        sx={{
          margin: theme => theme.spacing(1, 0),
          transform: 'initial',
          fontWeight: 'bold',
          fontSize: theme => theme.typography.body2.fontSize,
          fontFamily: theme => theme.typography.fontFamily,
          color: theme => theme.palette.text.primary,
          '&.Mui-focused': {
            color: theme => theme.palette.text.primary,
          },
        }}
      >
        {props.label}
      </InputLabel>
      <Autocomplete
        id={inputId}
        multiple
        disableCloseOnSelect
        aria-label={props.label}
        options={props.items}
        isOptionEqualToValue={(option, value) => option.value === value.value}
        getOptionLabel={option => option.label}
        onChange={props.onChange}
        slotProps={{
          popper: {
            style: {
              width: Math.max(menuWidth, FILTER_DROPDOWN_MIN_WIDTH),
            },
            sx: {
              minWidth: FILTER_DROPDOWN_MIN_WIDTH,
              maxWidth: 'calc(100vw - 32px)',
            },
          },
        }}
        sx={{
          '& .MuiAutocomplete-option': {
            alignItems: 'flex-start',
            whiteSpace: 'normal',
            overflow: 'visible',
            boxSizing: 'border-box',
          },
        }}
        renderOption={(renderProps, option, selectedOption) => {
          const { key, ...optionProps } = renderProps;
          return (
            <Box
              component="li"
              key={key}
              {...optionProps}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                width: '100%',
                columnGap: 1,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                  minHeight: optionControlRowHeight,
                }}
              >
                <Checkbox
                  icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                  checkedIcon={<CheckBoxIcon fontSize="small" />}
                  sx={{ p: 0.5, mr: 0.5 }}
                  checked={
                    props.selectedItems.find(
                      c => c.label === option.label.toString(),
                    )
                      ? true
                      : selectedOption.selected
                  }
                />
              </Box>
              {option.isBadge ? (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    flexShrink: 0,
                    minHeight: optionControlRowHeight,
                  }}
                >
                  <TaskAltIcon
                    style={{ color: option.badgeColor }}
                    sx={{ flexShrink: 0 }}
                  />
                </Box>
              ) : null}

              <Box
                sx={{
                  flex: '1 1 auto',
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  rowGap: 0.25,
                }}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    minHeight: optionControlRowHeight,
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="body1"
                    title={option.label}
                    sx={{
                      minWidth: 0,
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitBoxOrient: 'vertical',
                      WebkitLineClamp: 2,
                    }}
                  >
                    {option.label}
                  </Typography>
                </Box>
                {option.helperText ? (
                  <Typography variant="body2" color="text.secondary">
                    {option.helperText}
                  </Typography>
                ) : null}
              </Box>
              {typeof option.count === 'number' ? (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    flexShrink: 0,
                    minHeight: optionControlRowHeight,
                    ml: 'auto',
                  }}
                >
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: 'nowrap' }}
                  >
                    {option.count}
                  </Typography>
                </Box>
              ) : null}
            </Box>
          );
        }}
        size="small"
        value={props.selectedItems}
        popupIcon={
          <ExpandMoreIcon
            // eslint-disable-next-line no-restricted-syntax
            data-testid={`select-${props.label.toLowerCase().split(' ').join('-')}`}
          />
        }
        renderInput={params => <TextField {...params} variant="outlined" />}
      />
    </Box>
  );
};
