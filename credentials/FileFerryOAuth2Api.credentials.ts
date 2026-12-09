import type { ICredentialTestRequest, ICredentialType, INodeProperties, Icon } from 'n8n-workflow';

export class FileFerryOAuth2Api implements ICredentialType {
	name = 'fileFerryOAuth2Api';
	displayName = 'FileFerry OAuth2 API';
	icon: Icon = {
		light: 'file:../nodes/FileFerry/fileferry.svg',
		dark: 'file:../nodes/FileFerry/fileferry.dark.svg',
	};
	documentationUrl = 'https://fileferry.tinysmartapps.com/n8n/#connect';
	extends = ['oAuth2Api'];
	properties: INodeProperties[] = [
		{ displayName: 'Grant Type', name: 'grantType', type: 'hidden', default: 'pkce' },
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: 'https://file-ferry-api.tinysmartapps.com/api/fileferry/n8n/authorize',
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: 'https://file-ferry-api.tinysmartapps.com/api/fileferry/n8n/token',
		},
		{ displayName: 'Client ID', name: 'clientId', type: 'hidden', default: 'fileferry-n8n' },
		{
			displayName: 'Client Secret',
			name: 'clientSecret',
			type: 'hidden',
			default: '',
			typeOptions: { password: true },
		},
		{ displayName: 'Scope', name: 'scope', type: 'hidden', default: 'files.share' },
		{ displayName: 'Authentication', name: 'authentication', type: 'hidden', default: 'body' },
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
	];
	test: ICredentialTestRequest = {
		request: {
			method: 'GET',
			url: 'https://file-ferry-api.tinysmartapps.com/api/fileferry/n8n/connection',
		},
	};
}
