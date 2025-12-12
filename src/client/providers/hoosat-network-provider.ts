import { BaseProvider } from './base-provider';
import type { EndpointConfig } from './api-provider.interface';
import type {
  AddressBalance,
  AddressUtxos,
  TransactionSubmission,
  NetworkInfo,
  FeeRecommendation,
} from '../client-web.types';
import type { Transaction } from '@models/transaction.types';

export class HoosatNetworkProvider extends BaseProvider {
  protected get endpoints(): EndpointConfig {
    return {
      balance: '/addresses/:address/balance',
      utxos: '/addresses/:address/utxos',
      submitTransaction: '/transactions',
      networkInfo: '/info/htnd',
      feeEstimate: '/info/hashrate',
    };
  }

  protected transformResponse<T>(data: any): T {
    return {
      success: true,
      data: data
    } as any;
  }

  async getBalance(address: string): Promise<AddressBalance> {
    const endpoint = this.endpoints.balance.replace(':address', address);
    const response = await this.request<any>(endpoint);


    return {
      balance: response.data.balance
    };
  }

  async getUtxos(addresses: string[]): Promise<AddressUtxos> {
    const address = addresses[0];
    const endpoint = this.endpoints.utxos.replace(':address', address);
    const response = await this.request<any>(endpoint);

    const utxos = (response.data || []).map((utxo: any) => ({
      ...utxo,
      utxoEntry: {
        ...utxo.utxoEntry,
        scriptPublicKey: {
          version: utxo.utxoEntry.scriptPublicKey.version,
          script: utxo.utxoEntry.scriptPublicKey.scriptPublicKey,
        },
      },
    }));

    return {
      address,
      utxos
    };
  }

  async submitTransaction(transaction: Transaction): Promise<TransactionSubmission> {

    const submitRequest = {
      transaction: transaction,
      allowOrphan: false
    };

    const response = await this.request<any>(this.endpoints.submitTransaction, {
      method: 'POST',
      body: JSON.stringify(submitRequest),
    });

    return response.data;
  }

  async getNetworkInfo(): Promise<NetworkInfo> {
    const response = await this.request<any>(this.endpoints.networkInfo);
    const data = response.data;

    return {
      p2pId: data.p2pId || data.p2pIdHashed,
      mempoolSize: data.mempoolSize,
      serverVersion: data.version || data.serverVersion,
      isUtxoIndexed: data.isUtxoIndexed,
      isSynced: data.isSynced || data.synced,
    };
  }

  async getFeeEstimate(): Promise<FeeRecommendation> {
    const data = await this.request<any>(this.endpoints.feeEstimate);

    return {
      feeRate: data.feeRate || 1000,
      totalFee: data.totalFee || '1000',
      priority: data.priority || 'normal' as any,
      percentile: data.percentile || 50,
      basedOnSamples: data.basedOnSamples || 100,
    };
  }
}