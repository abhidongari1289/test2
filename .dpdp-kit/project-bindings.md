# Project Bindings — <project name>

Maps each generic binding in the `dpdp-controls` skill to the concrete code, service, document or setting in this repo.
Generated from the control files; regenerate with `python3 dpdp-kit/tools/gen-bindings-template.py` in the kit.

How to fill it in:
- `Use in this repo`: file path, service, config key, document or console setting.
- Missing: write `none — build it`. Not applicable: `n/a — <reason>`. Not visible from the repo: `not verified — <where to check>`.
- Record every answer to a control's "Decide before building" question under that control's **Decisions**.
- Write the date and branch you verified against at the top; re-verify after large changes.

Verified against: <branch>, <date>

## 01 Show Privacy Notice with Purpose, Retention, Rights

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `noticeStore` | |
| `noticeRenderer` | |
| `languageCatalog` | |
| `retentionSchedule` | |
| `contactDirectory` | |
| `recipientRegistry` | |
| `acceptanceStore` | |
| `noticeEditorRole` | |
| `summaryLayer` | |
| `eventLogger` | |
| `clockSource` | |

Decisions:

Gaps:

## 02 Capture Consent Within the App

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `consentCapture` | |
| `consentStore` | |
| `noticeRegistry` | |
| `purposeCatalog` | |
| `evidenceRecorder` | |
| `guardianCheck` | |
| `proxyRecorder` | |
| `consentGuard` | |
| `eventLogger` | |
| `alertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 03 Allow Easy Consent Withdrawal

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `consentStore` | |
| `purposeRegister` | |
| `noticeRegistry` | |
| `withdrawalService` | |
| `withdrawalPropagator` | |
| `processorNotifier` | |
| `confirmationSender` | |
| `consentHistoryView` | |
| `assistedWithdrawalQueue` | |
| `erasureQueue` | |
| `eventLogger` | |
| `alertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 04 Enforce Business Logic to Restrict Purpose

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `purposeRegister` | |
| `flowPurposeMap` | |
| `purposeCheck` | |
| `consentStore` | |
| `noticeRegistry` | |
| `messageClassifier` | |
| `recipientRegistry` | |
| `reasonRecorder` | |
| `withdrawalPropagator` | |
| `eventLogger` | |
| `alertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 05 Remove Unnecessary Fields

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `dataInventoryRegistry` | |
| `purposeRegister` | |
| `fieldAllowListRegistry` | |
| `responseShaper` | |
| `inputBinder` | |
| `exportBuilder` | |
| `outboundPayloadMapper` | |
| `snapshotStore` | |
| `logSanitizer` | |
| `retentionJob` | |
| `schemaMigrationRunner` | |
| `testDataGenerator` | |

Decisions:

Gaps:

## 06 Integrate SSO/MFA

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `authenticationPolicyStore` | |
| `loginOrchestrator` | |
| `secondFactorService` | |
| `factorEnrolmentService` | |
| `recoveryService` | |
| `identityProviderClient` | |
| `federatedIdentityLinker` | |
| `stepUpGuard` | |
| `codeStore` | |
| `attemptLimiter` | |
| `machineAccountRegister` | |
| `eventLogger` | |
| `notifier` | |
| `clockSource` | |

Decisions:

Gaps:

## 07 Implement Role-Based Access

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `permissionCatalogue` | |
| `roleStore` | |
| `roleAssignmentService` | |
| `authorizationGuard` | |
| `scopeResolver` | |
| `fieldPolicy` | |
| `approvalWorkflow` | |
| `accessReviewJob` | |
| `eventLogger` | |
| `sessionInvalidator` | |

Decisions:

Gaps:

## 08 Unique IDs Only

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `actorRegistry` | |
| `identifierIssuer` | |
| `actorContext` | |
| `serviceIdentityStore` | |
| `identityMappingStore` | |
| `identityLookupService` | |
| `logSanitizer` | |
| `accessChecker` | |
| `accountReview` | |
| `eventLogger` | |

Decisions:

Gaps:

## 09 Auto Logout

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `sessionStore` | |
| `credentialIssuer` | |
| `authGuard` | |
| `clientCredentialStore` | |
| `timeoutConfig` | |
| `eventLogger` | |
| `clockSource` | |

Decisions:

Gaps:

## 10 SQL Injection and XSS Protection

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `dataAccessLayer` | |
| `identifierMap` | |
| `inputValidator` | |
| `htmlSanitizer` | |
| `outputEncoder` | |
| `urlGuard` | |
| `securityHeaders` | |
| `errorHandler` | |
| `eventLogger` | |
| `dbAccountConfig` | |

Decisions:

Gaps:

## 11 OAuth2 and Token-Based Protection

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `authFlowClient` | |
| `tokenIssuer` | |
| `tokenValidator` | |
| `keyStore` | |
| `refreshStore` | |
| `clientTokenStore` | |
| `internalTokenIssuer` | |
| `rateLimiter` | |
| `eventLogger` | |
| `clockSource` | |

Decisions:

Gaps:

## 12 Enable Rate Limits

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `rateLimiter` | |
| `counterStore` | |
| `clientAddressResolver` | |
| `limitPolicyRegistry` | |
| `lockoutService` | |
| `captchaGuard` | |
| `ruleConfigStore` | |
| `eventLogger` | |
| `alertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 13 Enable CRUD Logs

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `auditRecorder` | |
| `auditStore` | |
| `actorResolver` | |
| `auditContext` | |
| `piiMinimiser` | |
| `auditPolicyRegistry` | |
| `auditReader` | |
| `eventLogger` | |
| `alertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 14 Track Failed Attempts

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `attemptRecorder` | |
| `attemptStore` | |
| `identifierPolicy` | |
| `clientAddressResolver` | |
| `failureClassifier` | |
| `lockLink` | |
| `recordReader` | |
| `recordIntegrity` | |
| `logForwarder` | |
| `alertSink` | |
| `accountNotifier` | |
| `retentionJob` | |
| `clockSource` | |

Decisions:

Gaps:

## 15 Retain Logs for 12 Months

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `logInventory` | |
| `retentionPolicyStore` | |
| `logStore` | |
| `logArchive` | |
| `logWriter` | |
| `expiryJob` | |
| `disposalRecordStore` | |
| `holdRegistry` | |
| `logAccessControl` | |
| `integrityProtector` | |
| `capacityAlertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 16 Forward Logs to a SIEM

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `logEmitter` | |
| `redactionFilter` | |
| `logShipper` | |
| `centralLogStore` | |
| `bufferStore` | |
| `alertSink` | |
| `clockSource` | |
| `logInventory` | |

Decisions:

Gaps:

## 17 Enable Delete Pipeline

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `deletionRequestStore` | |
| `retentionScheduleRegistry` | |
| `dataInventory` | |
| `legalHoldRegistry` | |
| `deletionOrchestrator` | |
| `storeAdapters` | |
| `processorNotifier` | |
| `backupPolicy` | |
| `deletionProofStore` | |
| `auditLogger` | |
| `ruleConfigStore` | |
| `alertSink` | |
| `clockSource` | |

Decisions:

Gaps:

## 18 Allow User Corrections

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `correctionRequestService` | |
| `correctableFieldRegistry` | |
| `recordOwnershipGuard` | |
| `identityVerifier` | |
| `approvalWorkflow` | |
| `correctionApplier` | |
| `correctionHistoryStore` | |
| `historyEncryptor` | |
| `notificationSender` | |
| `dueDateTracker` | |
| `eventLogger` | |
| `clockSource` | |

Decisions:

Gaps:

## 19 Provide Downloadable Data

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `callerIdentity` | |
| `personalDataSources` | |
| `sharedWithSources` | |
| `requestRegister` | |
| `fileBuilder` | |
| `selfServicePage` | |
| `privacyNotice` | |

Decisions:

Gaps:

## 20 Show DPO Details

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `contactSource` | |
| `contactDisplayPages` | |
| `rightsResponseTemplates` | |
| `grievanceChannel` | |
| `requestRegister` | |

Decisions:

Gaps:

## 21 Secure SDLC

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `ciSystem` | |
| `branchProtection` | |
| `prTemplate` | |
| `preCommitHooks` | |
| `securityGate` | |
| `securityRulesSkill` | |

Decisions:

Gaps:

## 22 Enable SAST

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `ciSystem` | |
| `sastTool` | |
| `sastConfig` | |
| `findingTracker` | |
| `securityRulesSkill` | |

Decisions:

Gaps:

## 23 App Vulnerability Scans

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `ciSystem` | |
| `scaTool` | |
| `containerScanTool` | |
| `dastTool` | |
| `findingTracker` | |
| `scanSchedule` | |

Decisions:

Gaps:

## 24 Perform Security UAT

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `testEnvironment` | |
| `testAccounts` | |
| `securityTestPlan` | |
| `pentestReports` | |
| `findingTracker` | |
| `releaseChecklist` | |

Decisions:

Gaps:

## 25 Enforce TLS 1.2+

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `edgeTls` | |
| `hstsSource` | |
| `serviceTls` | |
| `dbTls` | |
| `outboundHttpClient` | |

Decisions:

Gaps:

## 26 Store Secrets Securely

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `secretStore` | |
| `secretLoader` | |
| `ciSecretStore` | |
| `secretScanner` | |
| `keyRotation` | |

Decisions:

Gaps:

## 27 Document Flows

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `flowMapLocation` | |
| `personalDataSources` | |
| `thirdPartyRecipients` | |
| `prTemplate` | |

Decisions:

Gaps:

## 28 Mask PII

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `nonProdEnvironments` | |
| `piiFieldList` | |
| `maskingTool` | |
| `seedDataSource` | |
| `refreshProcedure` | |

Decisions:

Gaps:

## 29 Add CAPTCHA

Status: <Implemented | Partial | Missing | N/A>

| Binding | Use in this repo |
|---|---|
| `captchaProvider` | |
| `captchaVerifier` | |
| `captchaWidget` | |
| `captchaPolicy` | |
| `rateLimiter` | |

Decisions:

Gaps:
