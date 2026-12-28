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

import type { SecurityRemediationPackage } from '@red-hat-developer-hub/backstage-plugin-security-remediation-common';

/** Manifest shape we can render a suggestion for. */
export type ManifestTemplate =
  | 'maven'
  | 'nuget'
  | 'npm'
  | 'pypi'
  | 'golang'
  | 'cargo'
  | 'unknown';

/**
 * A reviewable suggestion for moving a package to a remediated version.
 *
 * These are synthesized from the package URL, not read from the project's
 * manifest, so `before`/`after` describe the declaration rather than the whole
 * file.
 */
export interface SuggestedChange {
  template: ManifestTemplate;
  /** Manifest that holds the change, when a template is known. */
  manifest?: string;
  /** Declaration before the change. */
  before?: string;
  /** Declaration after the change. */
  after?: string;
  /** Where else in the manifest the edit may belong. */
  note: string;
  /** Text the copy action puts on the clipboard. */
  copyText: string;
}

/** One rendered line of a before/after diff. */
export interface DiffLine {
  kind: 'context' | 'removed' | 'added';
  text: string;
}

const MAVEN_NOTE =
  'Apply where this dependency is declared. If the version comes from dependencyManagement or a parent BOM, update that instead.';
const NUGET_NOTE =
  'Apply where this package is declared. With central package management the version lives in Directory.Packages.props instead.';
const NPM_NOTE =
  'Keep the range style your manifest already uses, then run your package manager so the lockfile is refreshed.';
const PYPI_NOTE =
  'Pin or constrain the package where it is declared. A transitive dependency usually needs a constraint file or an upper bound on its parent.';
const GO_NOTE =
  'Run go mod tidy after changing the requirement so go.sum is updated.';
const CARGO_NOTE =
  'Run cargo update -p <package> after changing the requirement so Cargo.lock is updated.';
const UNKNOWN_NOTE =
  'No manifest template is known for this ecosystem. Copy the package URL and update the version where the dependency is declared.';

interface ParsedPurl {
  type: string;
  name: string;
  version?: string;
}

function decode(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Splits a package URL into its type, name, and version segments. */
export function parsePurl(purl: string): ParsedPurl | undefined {
  if (!purl.startsWith('pkg:')) {
    return undefined;
  }

  const withoutScheme = purl.slice(4);
  const typeEnd = withoutScheme.indexOf('/');
  if (typeEnd <= 0) {
    return undefined;
  }

  const type = withoutScheme.slice(0, typeEnd).toLowerCase();
  let body = withoutScheme.slice(typeEnd + 1);
  for (const separator of ['#', '?']) {
    const index = body.indexOf(separator);
    if (index >= 0) {
      body = body.slice(0, index);
    }
  }

  const versionStart = body.lastIndexOf('@');
  const name = decode(versionStart > 0 ? body.slice(0, versionStart) : body);
  const version =
    versionStart > 0 ? decode(body.slice(versionStart + 1)) : undefined;

  if (!name) {
    return undefined;
  }
  return { type, name, version };
}

/** Points a package URL at another version. */
export function purlWithVersion(purl: string, version: string): string {
  const qualifier = purl.search(/[?#]/);
  const base = qualifier >= 0 ? purl.slice(0, qualifier) : purl;
  const suffix = qualifier >= 0 ? purl.slice(qualifier) : '';
  const versionStart = base.lastIndexOf('@');
  const name = versionStart > 0 ? base.slice(0, versionStart) : base;
  return `${name}@${version}${suffix}`;
}

function mavenSnippet(group: string, artifact: string, version: string) {
  return [
    '<dependency>',
    `  <groupId>${group}</groupId>`,
    `  <artifactId>${artifact}</artifactId>`,
    `  <version>${version}</version>`,
    '</dependency>',
  ].join('\n');
}

function nugetSnippet(name: string, version: string) {
  return [
    '<ItemGroup>',
    `  <PackageReference Include="${name}" Version="${version}" />`,
    '</ItemGroup>',
  ].join('\n');
}

function npmSnippet(name: string, version: string) {
  return ['"dependencies": {', `  "${name}": "${version}"`, '}'].join('\n');
}

function goRequirement(modulePath: string, version: string) {
  const normalized = version.startsWith('v') ? version : `v${version}`;
  return `require ${modulePath} ${normalized}`;
}

function cargoRequirement(name: string, version: string) {
  return ['[dependencies]', `${name} = "${version}"`].join('\n');
}

/**
 * Builds the suggested change for one package and target version.
 *
 * The target version is chosen by the caller, usually the remediated build the
 * user picked in the dialog.
 */
export function suggestedChange(
  pkg: SecurityRemediationPackage,
  targetVersion: string,
): SuggestedChange {
  const parsed = parsePurl(pkg.purl);
  const from = pkg.version ?? parsed?.version;
  const copyText = purlWithVersion(pkg.purl, targetVersion);

  if (!parsed || !from) {
    return { template: 'unknown', note: UNKNOWN_NOTE, copyText };
  }

  if (parsed.type === 'maven') {
    const [group, artifact] = parsed.name.split('/');
    if (artifact) {
      return {
        template: 'maven',
        manifest: 'pom.xml',
        before: mavenSnippet(group, artifact, from),
        after: mavenSnippet(group, artifact, targetVersion),
        note: MAVEN_NOTE,
        copyText: mavenSnippet(group, artifact, targetVersion),
      };
    }
  }

  if (parsed.type === 'nuget') {
    return {
      template: 'nuget',
      manifest: '*.csproj',
      before: nugetSnippet(parsed.name, from),
      after: nugetSnippet(parsed.name, targetVersion),
      note: NUGET_NOTE,
      copyText: nugetSnippet(parsed.name, targetVersion),
    };
  }

  if (parsed.type === 'npm') {
    return {
      template: 'npm',
      manifest: 'package.json',
      before: npmSnippet(parsed.name, from),
      after: npmSnippet(parsed.name, targetVersion),
      note: NPM_NOTE,
      copyText: npmSnippet(parsed.name, targetVersion),
    };
  }

  if (parsed.type === 'pypi') {
    const requirement = parsed.name.toLowerCase();
    return {
      template: 'pypi',
      manifest: 'requirements.txt',
      before: `${requirement}==${from}`,
      after: `${requirement}==${targetVersion}`,
      note: PYPI_NOTE,
      copyText: `${requirement}==${targetVersion}`,
    };
  }

  if (parsed.type === 'golang') {
    return {
      template: 'golang',
      manifest: 'go.mod',
      before: goRequirement(parsed.name, from),
      after: goRequirement(parsed.name, targetVersion),
      note: GO_NOTE,
      copyText: goRequirement(parsed.name, targetVersion),
    };
  }

  if (parsed.type === 'cargo') {
    return {
      template: 'cargo',
      manifest: 'Cargo.toml',
      before: cargoRequirement(parsed.name, from),
      after: cargoRequirement(parsed.name, targetVersion),
      note: CARGO_NOTE,
      copyText: cargoRequirement(parsed.name, targetVersion),
    };
  }

  return { template: 'unknown', note: UNKNOWN_NOTE, copyText };
}

/** Line diff between two short snippets, with context lines preserved. */
export function diffLines(before: string, after: string): DiffLine[] {
  const left = before.split('\n');
  const right = after.split('\n');
  const lengths: number[][] = Array.from({ length: left.length + 1 }, () =>
    new Array<number>(right.length + 1).fill(0),
  );

  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      lengths[i][j] =
        left[i] === right[j]
          ? lengths[i + 1][j + 1] + 1
          : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      lines.push({ kind: 'context', text: left[i] });
      i += 1;
      j += 1;
    } else if (lengths[i + 1][j] >= lengths[i][j + 1]) {
      lines.push({ kind: 'removed', text: left[i] });
      i += 1;
    } else {
      lines.push({ kind: 'added', text: right[j] });
      j += 1;
    }
  }
  while (i < left.length) {
    lines.push({ kind: 'removed', text: left[i] });
    i += 1;
  }
  while (j < right.length) {
    lines.push({ kind: 'added', text: right[j] });
    j += 1;
  }
  return lines;
}
