# VIPER Integration Staging

This directory is additive to Computer Wisdom's existing ALMS, JOY, and constitutional index. It does not alter deployment.

Machine validator: `tools/viper/verify_cycle.py <unpacked-cycle-directory>`

Before version promotion: independently compare exact primary-source bytes, review repository diff, and replay baseline and adversarial fixtures. A SHA-256 match proves byte consistency, not truth.

Source-of-truth gates: `authority:false`, human control, CI-FIRST, no spend/deploy/sign.

GitHub branch inclusion alone is **not** verified runtime activation. Remote ALMS and Cloudflare R2 replication remain on HOLD.
