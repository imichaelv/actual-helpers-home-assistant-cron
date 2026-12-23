# Only JavaScript and ready-made binaries, so building once is enough for every architecture
FROM --platform=$BUILDPLATFORM node:24.15.0-alpine AS builder

RUN apk add --no-cache git

# renovate: datasource=git-refs packageName=https://github.com/psybers/actual-helpers branch=main
ARG HELPERS_COMMIT=df4c3fbde0e6d267c99a75b0d839b8d29c7b4129

WORKDIR /usr/src/app
RUN git clone https://github.com/psybers/actual-helpers . \
    && git checkout ${HELPERS_COMMIT} \
    && rm -rf .git

# Our own package files: fixed versions, plus luxon for the annuity script
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY run.js monthly.js ./
COPY custom_scripts/apply-annuity.js custom_scripts/annuity.js ./

FROM node:24.15.0-alpine

WORKDIR /usr/src/app
COPY --from=builder /usr/src/app /usr/src/app

CMD ["node", "run.js"]
