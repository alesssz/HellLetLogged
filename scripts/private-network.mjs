// Docker opens the ports of the local Supabase to the whole network, and its passwords
// are known to all. On this Docker network only this computer reaches them; the Supabase
// CLI uses it because it has the name the CLI would give its own.
import { execFileSync } from 'node:child_process'

const NAME = 'supabase_network_hell-let-logged'
const ADDRESS = 'com.docker.network.bridge.host_binding_ipv4'

const network = (...args) => execFileSync('docker', ['network', ...args], { encoding: 'utf8' })

if (!network('ls', '--quiet', '--filter', `name=^${NAME}$`)) {
  network('create', '--opt', `${ADDRESS}=127.0.0.1`, NAME)
} else if (!network('inspect', NAME).includes(ADDRESS)) {
  console.error('The local Supabase is open to the whole network. Run `pnpm db:stop`, then start it again.')
  process.exitCode = 1
}
