import * as core from '@actions/core'
import * as github from '@actions/github'
import { RestEndpointMethodTypes } from '@octokit/plugin-rest-endpoint-methods/dist-types/generated/parameters-and-response-types.js'

type Octokit = ReturnType<typeof github.getOctokit>

export type PullData = RestEndpointMethodTypes['pulls']['create']['response']['data']
export type PullRequest = RestEndpointMethodTypes['pulls']['create']['parameters']

export class GitHub {
    private readonly octokit: Octokit

    constructor(token: string) {
        this.octokit = github.getOctokit(token)
    }

    async createPull(data: PullRequest) {
        core.debug(`createPull: ${JSON.stringify(data)}`)
        const response = await this.octokit.rest.pulls.create(data)
        return response.data
    }

    async getRepository(data: { owner: string; repo: string }) {
        core.debug(`getRepository: ${JSON.stringify(data)}`)
        const response = await this.octokit.rest.repos.get(data)
        return response.data
    }
}
