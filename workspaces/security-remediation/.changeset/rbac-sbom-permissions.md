---
'@red-hat-developer-hub/backstage-plugin-security-remediation': patch
'@red-hat-developer-hub/backstage-plugin-security-remediation-backend': patch
'@red-hat-developer-hub/backstage-plugin-security-remediation-common': patch
---

Gate SBOM access behind the permission framework: the entity tab, coverage page
and home widgets only register for users allowed
`security-remediation.sbom.read`, and upload requires
`security-remediation.sbom.upload`. The permission definitions live in the common
package so frontend and backend share them.
