# ${{ values.name }}

${{ values.description }}

This service is part of the Security remediation demo. Its dependency tree is
deliberately pinned to versions that the Lightwell advisory feed marks as
affected, so the Remediation tab in Red Hat Developer Hub has something to work
with.

## Build an SBOM

```bash
mvn -B package
```

`target/bom.json` is a CycloneDX document. A pre-generated copy lives at
`sbom.cdx.json` so you can demo the flow without running Maven.

## Operationalize the SBOM

1. Open the component in Developer Hub and select the **Security remediation** tab.
2. Choose **Upload SBOM** and pick `sbom.cdx.json`.
3. Review the findings, the remediated builds and the generated Renovate rule.

## Apply the remediated build

Edit `pom.xml` and replace the affected versions with the remediated builds
shown in the Security remediation tab, for example:

```xml
<dependency>
  <groupId>ch.qos.logback</groupId>
  <artifactId>logback-classic</artifactId>
  <version>1.2.11.rhlw-00001</version>
</dependency>
```

Do not upgrade to `1.2.13`: Maven Central sorts higher than the Lightwell build,
but it does not contain the same backported fixes. The `renovate.json` in this
repository constrains Renovate to the remediated release line for the same
reason.
