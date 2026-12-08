import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const BASE_URL = 'https://tarostarot.com/api/v1';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export class TarosTarot implements INodeType {
	description: INodeTypeDescription = {
		displayName: "Taro's Tarot",
		name: 'tarosTarot',
		icon: 'file:tarosTarot.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: "Draw deterministic daily tarot cards, random draws, and look up 78-card Rider-Waite-Smith meanings via Taro's Tarot.",
		defaults: {
			name: "Taro's Tarot",
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Get Daily Card',
						value: 'getDailyCard',
						description: 'Get the deterministic daily tarot card for today or a specific UTC date',
						action: 'Get the daily tarot card',
					},
					{
						name: 'Draw Random Card',
						value: 'drawRandomCard',
						description: 'Draw a random card from the 78-card Rider-Waite-Smith tarot deck',
						action: 'Draw a random tarot card',
					},
					{
						name: 'Look Up Card Meaning',
						value: 'lookupCardMeaning',
						description: 'Look up upright and reversed meanings and keywords for any card by slug',
						action: 'Look up a tarot card meaning',
					},
				],
				default: 'getDailyCard',
			},
			{
				displayName: 'UTC Date',
				name: 'date',
				type: 'string',
				default: '',
				placeholder: '2026-12-08',
				description: 'Optional UTC calendar date in YYYY-MM-DD format. Leave blank to draw today’s UTC daily card.',
				displayOptions: {
					show: {
						operation: ['getDailyCard'],
					},
				},
			},
			{
				displayName: 'Allow Reversed',
				name: 'allowReversed',
				type: 'boolean',
				default: true,
				description: 'Whether the drawn card may appear reversed as well as upright',
				displayOptions: {
					show: {
						operation: ['getDailyCard', 'drawRandomCard'],
					},
				},
			},
			{
				displayName: 'Card Slug',
				name: 'slug',
				type: 'string',
				required: true,
				default: 'the-fool',
				placeholder: 'the-fool',
				description: 'Canonical slug of the tarot card (for example, the-fool, the-high-priestess, or ace-of-cups)',
				displayOptions: {
					show: {
						operation: ['lookupCardMeaning'],
					},
				},
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				let requestOptions: IHttpRequestOptions;

				if (operation === 'getDailyCard') {
					const rawDate = (this.getNodeParameter('date', i, '') as string).trim();
					const allowReversed = this.getNodeParameter('allowReversed', i, true) as boolean;

					if (rawDate !== '' && !ISO_DATE_RE.test(rawDate)) {
						throw new NodeOperationError(
							this.getNode(),
							'UTC Date must be in YYYY-MM-DD format (for example, 2026-12-08).',
							{ itemIndex: i },
						);
					}

					const qs: IDataObject = {
						allowReversed: String(allowReversed),
					};
					if (rawDate !== '') {
						qs.date = rawDate;
					}

					requestOptions = {
						method: 'GET',
						url: `${BASE_URL}/daily-card`,
						qs,
						headers: { Accept: 'application/json' },
						json: true,
					};
				} else if (operation === 'drawRandomCard') {
					const allowReversed = this.getNodeParameter('allowReversed', i, true) as boolean;
					requestOptions = {
						method: 'GET',
						url: `${BASE_URL}/daily-card`,
						qs: {
							mode: 'random',
							allowReversed: String(allowReversed),
						},
						headers: { Accept: 'application/json' },
						json: true,
					};
				} else if (operation === 'lookupCardMeaning') {
					const rawSlug = (this.getNodeParameter('slug', i) as string).trim().toLowerCase();
					if (!rawSlug) {
						throw new NodeOperationError(
							this.getNode(),
							'Card Slug is required (for example, the-fool or ace-of-cups).',
							{ itemIndex: i },
						);
					}

					requestOptions = {
						method: 'GET',
						url: `${BASE_URL}/cards/${encodeURIComponent(rawSlug)}`,
						headers: { Accept: 'application/json' },
						json: true,
					};
				} else {
					throw new NodeOperationError(
						this.getNode(),
						`Unsupported operation: ${operation}`,
						{ itemIndex: i },
					);
				}

				const response = (await this.helpers.httpRequest(requestOptions)) as IDataObject;
				returnData.push({
					json: response,
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					const message = error instanceof Error ? error.message : String(error);
					returnData.push({
						json: { error: message },
						pairedItem: { item: i },
					});
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
