# Development-mode image for reviewers: `docker compose up` at the repo root.
# Local development runs Rails on the host instead (see docs/features/F0-skeleton.md).
FROM ruby:3.4.13-slim

# libpq-dev and build tools compile the pg gem; postgresql-client gives pg_isready.
RUN apt-get update -qq && \
    apt-get install -y --no-install-recommends build-essential libpq-dev libyaml-dev postgresql-client && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV RAILS_ENV=development

# Gems first, so code-only changes reuse this layer.
COPY Gemfile Gemfile.lock .ruby-version ./
RUN bundle install

COPY . .

ENTRYPOINT ["bin/docker-entrypoint"]
EXPOSE 3000
CMD ["bin/rails", "server", "-b", "0.0.0.0", "-p", "3000"]
