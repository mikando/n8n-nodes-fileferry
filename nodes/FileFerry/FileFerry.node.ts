import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import type {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

const shareUrl = 'https://file-ferry-api.tinysmartapps.com/api/fileferry/n8n/files/share';

export class FileFerry implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'FileFerry',
		name: 'fileFerry',
		icon: { light: 'file:fileferry.svg', dark: 'file:fileferry.dark.svg' },
		usableAsTool: true,
		group: ['output'],
		version: 1,
		subtitle: 'Share File',
		description: 'Upload a file and return an expiring download link',
		defaults: { name: 'FileFerry' },
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'fileFerryOAuth2Api', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [{ name: 'Share File', value: 'share', action: 'Share a file' }],
				default: 'share',
			},
			{
				displayName: 'Input Binary Field',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				description: 'Name of the incoming binary field containing the file',
			},
			{
				displayName: 'Keep File for Days',
				name: 'keepForDays',
				type: 'number',
				default: 1,
				typeOptions: { minValue: 1, maxValue: 365, numberPrecision: 0 },
				required: true,
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Download Password',
						name: 'password',
						type: 'string',
						typeOptions: { password: true },
						default: '',
					},
					{
						displayName: 'Logo URL',
						name: 'logoUri',
						type: 'string',
						default: '',
						description:
							'HTTPS URL of the logo on the password entry page. Requires a download password.',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const result: INodeExecutionData[] = [];
		for (let index = 0; index < items.length; index++) {
			try {
				const field = this.getNodeParameter('binaryPropertyName', index) as string;
				const days = this.getNodeParameter('keepForDays', index) as number;
				const { password, logoUri } = this.getNodeParameter('options', index) as {
					password?: string;
					logoUri?: string;
				};
				if (!Number.isInteger(days) || days < 1 || days > 365)
					throw new NodeOperationError(
						this.getNode(),
						'Choose a retention period of 1 to 365 whole days.',
					);
				if (
					logoUri &&
					(!password || !URL.canParse(logoUri) || new URL(logoUri).protocol !== 'https:')
				) {
					throw new NodeOperationError(
						this.getNode(),
						'A logo requires a download password and an absolute HTTPS URL.',
					);
				}
				const file = this.helpers.assertBinaryData(index, field);
				const bytes = await this.helpers.getBinaryDataBuffer(index, field);
				if (!bytes.length) throw new NodeOperationError(this.getNode(), 'Select a non-empty file.');
				const form = new FormData();
				form.append(
					'file',
					new Blob([new Uint8Array(bytes)], { type: file.mimeType || 'application/octet-stream' }),
					file.fileName || 'file',
				);
				form.append('keepForDays', String(days));
				if (password) form.append('password', password);
				if (logoUri) form.append('logoUri', logoUri);
				// n8n can replay this body after an OAuth refresh. Preserve its generated multipart boundary.
				const multipart = new Response(form);
				const response = await this.helpers.httpRequestWithAuthentication.call(
					this,
					'fileFerryOAuth2Api',
					{
						method: 'POST',
						url: shareUrl,
						body: Buffer.from(await multipart.arrayBuffer()),
						headers: { 'Content-Type': multipart.headers.get('content-type')! },
						disableFollowRedirect: true,
						json: true,
					},
				);
				if (typeof response?.downloadUrl !== 'string' || !response.downloadUrl)
					throw new NodeOperationError(this.getNode(), 'FileFerry returned no download URL.');
				result.push({ json: { downloadUrl: response.downloadUrl }, pairedItem: { item: index } });
			} catch (error) {
				if (!this.continueOnFail()) {
					throw new NodeOperationError(
						this.getNode(),
						error instanceof Error ? error : String(error),
						{ itemIndex: index },
					);
				}
				result.push({
					json: { error: error instanceof Error ? error.message : String(error) },
					pairedItem: { item: index },
				});
			}
		}
		return [result];
	}
}
