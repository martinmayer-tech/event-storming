# The tools that encrypt a backup and copy it to Azure Storage (ADR-0167). Alpine signs these packages.
FROM alpine:3.23
RUN apk add --no-cache age curl rclone
COPY offsite.sh /offsite.sh
ENTRYPOINT ["sh", "/offsite.sh"]
