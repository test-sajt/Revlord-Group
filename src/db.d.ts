import type {User,Profile,Tables,InboxItem,Message} from './types';
export const configured:boolean,emailEnabled:boolean;
export function session():Promise<User|null>;
export function watchAuth(fn:(u:User|null)=>void):()=>void;
export function google():Promise<void>;
export function callback(code:string):Promise<unknown>;
export function email(mode:string,address:string,password:string):Promise<unknown>;
export function logout():Promise<void>;
export function profile(user:User):Promise<Profile>;
export function rows<K extends keyof Tables>(table:K,filters?:Record<string,string|boolean>,columns?:string,order?:string):Promise<Tables[K][]>;
export function insert<K extends keyof Tables>(table:K,data:Partial<Tables[K]>):Promise<Tables[K]>;
export function update<K extends keyof Tables>(table:K,id:string,data:Partial<Tables[K]>):Promise<Tables[K]>;
export function remove(table:keyof Tables,id:string):Promise<void>;
export function rpc<T=unknown>(name:string,args:Record<string,unknown>):Promise<T>;
export function upload(bucket:string,path:string,file:File):Promise<string>;
export function dropFile(bucket:string,path:string):Promise<void>;
export function avatar(path:string):string;
export function imageUrl(path:string):Promise<string>;
export function listen(thread:string,refresh:()=>void):()=>void;
export function listenInbox(refresh:()=>void):()=>void;
export function inbox():Promise<InboxItem[]>;
export function markRead(thread:string):Promise<void>;
export function mediaUrl(bucket:string,path:string):Promise<string>;

export function chatHistory(thread:string):Promise<Message[]>;
export function liveChatHistory():Promise<import('./types').LiveChatMessage[]>;
export function sendLiveChat(sender:string,body:string):Promise<import('./types').LiveChatMessage>;
export function listenLiveChat(refresh:()=>void):()=>void;
export function deleteChatForMe(thread:string):Promise<void>;

export const pushConfigured:boolean;
export function canNotify():boolean;
export function enableNotifications(userId:string):Promise<'local'|'push'>;
export function disableNotifications():Promise<void>;
export function notificationsEnabled():Promise<boolean>;
export function showInTabNotification(threadId:string):Promise<void>;

export function partnerLogo(path:string):string;
