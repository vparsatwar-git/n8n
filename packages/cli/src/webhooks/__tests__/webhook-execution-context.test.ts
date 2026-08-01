import type { INode, IWebhookData, IWorkflowDataProxyAdditionalKeys, Workflow } from 'n8n-workflow';
import { mock } from 'vitest-mock-extended';

import { WebhookExecutionContext } from '../webhook-execution-context';

// Every read of a webhook description field goes through this class, so it is
// where the description's native `resolve` equivalent has to be applied. Miss it
// for one field and `LiveWebhooks`, which skipped acquiring an isolate because
// the description is natively resolvable, serves a 500 instead of a response.
describe('WebhookExecutionContext', () => {
	const responseData = () => 'noData';
	const workflow = mock<Workflow>({
		expression: mock<Workflow['expression']>(),
	});
	const node = mock<INode>({ name: 'Webhook', parameters: {} });

	const context = new WebhookExecutionContext(
		workflow,
		node,
		// A plain object, not `mock<IWebhookData>`: a deep mock auto-creates
		// `resolve[field]` for every field, which is the opposite of what these
		// tests check.
		{
			webhookDescription: {
				name: 'default',
				httpMethod: 'POST',
				path: '={{$parameter["path"]}}',
				responseData: '={{(function (p) { return p.responseData; })($parameter)}}',
				resolve: { responseData },
			},
		} as IWebhookData,
		'trigger',
		mock<IWorkflowDataProxyAdditionalKeys>(),
	);

	it('passes the declared resolver when evaluating a simple value', () => {
		context.evaluateSimpleWebhookDescriptionExpression('responseData');

		expect(workflow.expression.getSimpleParameterValue).toHaveBeenCalledWith(
			node,
			expect.any(String),
			'trigger',
			expect.anything(),
			undefined,
			undefined,
			responseData,
		);
	});

	it('passes the declared resolver when evaluating a complex value', () => {
		context.evaluateComplexWebhookDescriptionExpression('responseData');

		expect(workflow.expression.getComplexParameterValue).toHaveBeenCalledWith(
			node,
			expect.any(String),
			'trigger',
			expect.anything(),
			undefined,
			undefined,
			{},
			responseData,
		);
	});

	it('passes no resolver for a field that declares none', () => {
		context.evaluateSimpleWebhookDescriptionExpression('path');

		expect(workflow.expression.getSimpleParameterValue).toHaveBeenLastCalledWith(
			node,
			'={{$parameter["path"]}}',
			'trigger',
			expect.anything(),
			undefined,
			undefined,
			undefined,
		);
	});
});
