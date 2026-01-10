import * as core from '@actions/core'
import * as github from '@actions/github'
import { GitHub, PullData, PullRequest } from './github.js'

const inputs = {
    repository: core.getInput('repository', { required: true }),
    head: core.getInput('head', { required: true }),
    base: core.getInput('base'),
    title: core.getInput('title'),
    body: core.getInput('body'),
    summary: core.getBooleanInput('summary'),
    token: core.getInput('token'),
}

type Inputs = typeof inputs

async function main() {
    const version: string = process.env.GITHUB_ACTION_REF
        ? `\u001b[35;1m${process.env.GITHUB_ACTION_REF}`
        : '\u001b[33;1mSource'
    core.info(`🏳️ Starting Create Pull Action - ${version}`)

    // Inputs
    core.startGroup('Inputs')
    console.log(inputs)
    core.endGroup() // Inputs

    // Variables
    const title = `Changes from ${github.context.workflow}`
    const url = `${github.context.serverUrl}/${github.context.repo.owner}/${github.context.repo.repo}/actions/runs/${github.context.runId}`
    const body = `Triggered by \`${github.context.actor}\` in workflow [${github.context.workflow}](${url}).`

    const api = new GitHub(inputs.token)
    const repo = inputs.repository.split('/')

    const data = {
        owner: repo[0],
        repo: repo[1],
        head: inputs.head,
        title: inputs.title || title,
        body: inputs.body || body,
    } as PullRequest

    if (inputs.base) {
        data.base = inputs.base
    } else {
        const repository = await api.getRepository(data)
        data.base = repository.default_branch
    }
    core.startGroup('Request data')
    console.log(data)
    core.endGroup() // data

    // Processing
    core.info('⌛ Creating Pull Request...')
    const pull = await api.createPull(data)
    core.startGroup('Response data')
    console.log(JSON.stringify(pull, null, 2))
    core.endGroup() // pull
    core.info(`🚀 Pull Request Created: ${pull.html_url}`)

    // Summary
    if (inputs.summary) {
        core.info('📝 Writing Job Summary')
        try {
            await addSummary(inputs, pull)
        } catch (e) {
            console.log(e)
            if (e instanceof Error) core.error(`Error writing Job Summary ${e.message}`)
        }
    }

    // Outputs
    core.setOutput('pull', pull)
    core.setOutput('html_url', pull.html_url)
    core.setOutput('id', pull.id)
    core.setOutput('number', pull.number)

    core.info(`✅ \u001b[32;1mFinished Success`)
}

async function addSummary(inputs: Inputs, pull: PullData) {
    core.summary.addRaw('## Create Pull Action\n')
    core.summary.addRaw(
        `🚀 Created Pull Request [#${pull.number}](${pull.html_url}) **${pull.title}**`
    )
    core.summary.addRaw('\n')

    const cleanInputs = Object.fromEntries(
        Object.entries(inputs).filter(([key]) => key !== 'token')
    )
    const yaml = Object.entries(cleanInputs)
        .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
        .join('\n')
    core.summary.addRaw('<details><summary>Inputs</summary>')
    core.summary.addCodeBlock(yaml, 'yaml')
    core.summary.addRaw('</details>\n')

    const text = 'View Documentation, Report Issues or Request Features'
    const link = 'https://github.com/cssnr/create-pull-action'
    core.summary.addRaw(`\n[${text}](${link}?tab=readme-ov-file#readme)\n\n---`)
    await core.summary.write()
}

try {
    await main()
} catch (e) {
    console.log(e)
    if (e instanceof Error) core.setFailed(e.message)
}
