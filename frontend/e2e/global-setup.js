import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

// Every run starts from the seeds and an empty inbox. db:seed:replant
// truncates the tables and reseeds; db:reset would have to drop the
// database, which the running api and sidekiq keep open.
export default function globalSetup() {
  const inApi = (command) =>
    execSync(`docker compose exec -T api ${command}`, {
      cwd: repoRoot,
      stdio: 'inherit',
    })

  inApi('bin/rails db:seed:replant')
  inApi("sh -c 'rm -rf tmp/letter_opener/*'")
}
